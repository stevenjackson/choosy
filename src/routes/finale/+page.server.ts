import { redirect } from '@sveltejs/kit';
import { finalistRows, finalists, lineup, type FinaleRow } from '#lib/core/finale';
import { replayRoundOne } from '#lib/core/finale/round-one';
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

// phase says which screen everyone is on. Each phase has its own component.
// waiting carries the lineup too, so an impatient phone can skip ahead to it.
export const load: PageServerLoad = async ({ locals, depends }) => {
  // The page re-runs this load when it polls, so every phone follows the shared state.
  depends('finale:state');

  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const [votes, champions, games, names, finale] = await Promise.all([
    voteStore().forSession(session.id),
    championStore().forSession(session.id),
    gameCatalog().listGames(),
    peopleStore().names(),
    finaleStore().forSession(session.id)
  ]);

  // Display only: who the row reads as. The viewer shows as "Yours", e.g. "Yours + Jun".
  const holderOf = (row: FinaleRow) => {
    if (row.source === 'wildcard') return 'Wildcard';
    if (row.source === 'house') return 'House pick';
    return row.senders
      .map((person) => (person === locals.personId ? 'Yours' : (names.get(person) ?? '')))
      .join(' + ');
  };

  // Live until the finale starts, then fixed.
  const finaleRows = finale
    ? finalistRows(finale.finalists, champions, games)
    : lineup({ session, games, votes }, champions);
  const rows = finaleRows.map((row) => ({
    id: row.id,
    game: row.gameName,
    holder: holderOf(row)
  }));

  const chosen = new Set(champions.map((champion) => champion.person));
  const waiting = voters(votes, names).filter((voter) => !chosen.has(voter.id));

  if (!finale) {
    const phase = waiting.length > 0 ? ('waiting' as const) : ('lineup' as const);
    return { phase, setup: session, champions: rows, waiting };
  }

  const { stage, saved, fallen } = replayRoundOne({
    finalists: finale.finalists.map(({ game }) => game),
    champions,
    moves: finale.moves,
    started: finale.started,
    now: Date.now()
  });

  return {
    phase: 'trapdoor' as const,
    setup: session,
    champions: rows,
    waiting,
    stage,
    saved,
    fallen
  };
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
