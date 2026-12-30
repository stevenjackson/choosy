import { redirect } from '@sveltejs/kit';
import { finalistRows, finalists, lineup, type FinaleRow } from '#lib/core/finale';
import type { TrapdoorStage } from '#lib/components/finale/Trapdoor.svelte';
import { replayRoundOne, type RoundOneStage } from '#lib/core/finale/round-one';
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
export const load = async ({ locals, depends }: Parameters<PageServerLoad>[0]) => {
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

  const savedBy = (personId: string) =>
    personId === locals.personId ? 'You' : (names.get(personId) ?? 'Someone');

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
    if (waiting.length > 0) {
      return { phase: 'waiting' as const, setup: session, champions: rows, waiting };
    }
    return { phase: 'lineup' as const, setup: session, champions: rows, waiting };
  }

  const { stage, saved, fallen } = replayRoundOne({
    finalists: finale.finalists.map(({ game }) => game),
    champions,
    moves: finale.moves,
    started: finale.started,
    now: Date.now()
  });

  // One game left means it won. With more, the group stays here until there's a next round to go to.
  const standing = finale.finalists.filter(({ game }) => !fallen.includes(game));
  if (stage.kind === 'over' && standing.length === 1) {
    redirect(303, `/winner/${standing[0].game}?kind=group`);
  }

  // Round 1 is over with more than one game standing: everyone sees the saved games before round 2.
  if (stage.kind === 'over') {
    const remaining = rows.filter((row) => !fallen.includes(row.id));
    return {
      phase: 'intermission' as const,
      remaining
    };
  }

  return {
    phase: 'trapdoor' as const,
    setup: session,
    champions: rows,
    waiting,
    stage: stageFor(stage, locals.personId, savedBy),
    saved: saved.map(({ game, person }) => ({ game, by: savedBy(person) })),
    fallen,
    yourSave: saved.find(({ person }) => person === locals.personId)?.game ?? null
  };
};

// The stage as one viewer sees it: names instead of person ids, and whether they can save this game.
function stageFor(
  stage: RoundOneStage,
  viewer: string,
  savedBy: (person: string) => string
): TrapdoorStage {
  if (stage.kind === 'up') {
    const { kind, game, canSave, msLeft } = stage;
    return {
      kind,
      game,
      youCanSave: canSave.includes(viewer),
      doomed: canSave.length === 0,
      msLeft
    };
  }
  if (stage.kind === 'saved') {
    const { kind, game, person, msLeft } = stage;
    return { kind, game, by: savedBy(person), msLeft };
  }
  return stage;
}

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
  },

  // Stub: round 2 isn't built yet, so Deal only reloads the page for now.
  deal: async () => {
    redirect(303, '/finale');
  },

  // Saves the game on the trapdoor. Replays round 1 first, so only the game that's up now can be saved, by someone allowed to.
  // A refused save does nothing: the page reloads and shows what really happened.
  save: async ({ request, locals }) => {
    // Taken first, so slow reads don't make a save late.
    const now = Date.now();
    const person = locals.personId;

    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const [form, champions, finale] = await Promise.all([
      request.formData(),
      championStore().forSession(session.id),
      finaleStore().forSession(session.id)
    ]);
    if (!finale) redirect(303, '/finale');

    const { stage } = replayRoundOne({
      finalists: finale.finalists.map(({ game }) => game),
      champions,
      moves: finale.moves,
      started: finale.started,
      now
    });

    const game = Number(form.get('game'));
    if (stage.kind === 'up' && stage.game === game && stage.canSave.includes(person)) {
      await finaleStore().recordMove(session.id, 1, { person, game, time: now });
    }
    redirect(303, '/finale');
  }
};

// Each phase's data as its own shape, so the page can narrow on phase.
export type FinaleData = Awaited<ReturnType<typeof load>>;
