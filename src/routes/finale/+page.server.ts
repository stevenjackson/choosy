import { redirect } from '@sveltejs/kit';
import type { Champion } from '#lib/core/champion';
import {
  finalistRows,
  finalists,
  lineup,
  waitingVoters,
  type Finale,
  type FinaleRow
} from '#lib/core/finale';
import type { TrapdoorStage } from '#lib/components/finale/Trapdoor.svelte';
import type { KnifeRound } from '#lib/core/finale/knife-round';
import { MAX_ROUNDS, replayFinale } from '#lib/core/finale/replay';
import type { RoundOne, RoundOneStage } from '#lib/core/finale/round-one';
import type { Voter } from '#lib/core/voters';
import type { CurrentSession } from '#lib/ports/sessions';
import {
  championStore,
  finaleStore,
  gameCatalog,
  peopleStore,
  sessionStore,
  voteStore
} from '#lib/wiring.server';
import type { Actions, PageServerLoad } from './$types';

// What the lineup is built from: the session's votes, champions and the game catalog.
async function lineupInputs(sessionId: string) {
  const [votes, champions, games] = await Promise.all([
    voteStore().forSession(sessionId),
    championStore().forSession(sessionId),
    gameCatalog().listGames()
  ]);
  return { votes, champions, games };
}

// phase says which screen everyone is on. Each phase has its own component.
// waiting carries the lineup too, so an impatient phone can skip ahead to it.
export const load = async ({ locals, depends }: Parameters<PageServerLoad>[0]) => {
  // The page re-runs this load when it polls, so every phone follows the shared state.
  depends('finale:state');

  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const [{ votes, champions, games }, names, finale] = await Promise.all([
    lineupInputs(session.id),
    peopleStore().names(),
    finaleStore().forSession(session.id)
  ]);

  // Live until the finale starts, then fixed.
  const finaleRows = finale
    ? finalistRows(finale.finalists, champions, games)
    : lineup({ session, games, votes }, champions);

  const view = asViewer(locals.personId, names);

  const rows = finaleRows.map((row) => ({
    id: row.id,
    game: row.gameName,
    holder: view.holderOf(row)
  }));

  const waiting = waitingVoters(votes, champions, names);

  if (!finale) return lobbyPhase(session, rows, waiting);

  const { step, standing } = replayFinale(finale, champions, Date.now());
  switch (step.kind) {
    case 'trapdoor':
      return roundOne({ session, rows, viewer: locals.personId, view }, step.round);
    case 'knife':
      return knifePhase(
        { rows, viewer: locals.personId, view, finale, champions, standing },
        step.round
      );
    case 'next-round':
      return intermissionPhase(rows, standing, step.number);
    case 'winner':
      return redirect(303, `/winner/${step.game}?kind=group`);
    case 'contenders':
      return redirect(303, `/contenders`);
  }
};

// The names as one viewer sees them: "Yours" and "You" for their own, otherwise the person's name.
function asViewer(viewer: string, names: Map<string, string>) {
  const holderOf = (row: FinaleRow, viewer: string, names: Map<string, string>) => {
    if (row.source === 'wildcard') return 'Wildcard';
    if (row.source === 'house') return 'House pick';
    return row.senders
      .map((person) => (person === viewer ? 'Yours' : (names.get(person) ?? '')))
      .join(' + ');
  }

  return {
    holderOf: (row: FinaleRow) => holderOf(row, viewer, names),
    savedBy: (personId: string) => personId === viewer ? 'You' : (names.get(personId) ?? 'Someone')
  };
}

// Round 1 is running: the trapdoor, with the stage, saves and fallen games as this viewer sees them.
function roundOne(
  input: {
    session: CurrentSession;
    rows: { id: number; game: string; holder: string }[];
    viewer: string;
    view: ReturnType<typeof asViewer>;
  },
  replay: RoundOne
) {
  const { session, rows, viewer, view } = input;
  const { stage, saved, fallen } = replay;
  const by = view.savedBy;
  return {
    phase: 'trapdoor' as const,
    setup: session,
    champions: rows,
    stage: stageFor(stage, viewer, by),
    saved: saved.map(({ game, person }) => ({ game, by: by(person) })),
    fallen,
    yourSave: saved.find(({ person }) => person === viewer)?.game ?? null
  };
}

// A knife round is running, as this viewer sees it. Everything here goes to the phone, so it never says who has the
// knife, or whose rope is whose. A viewer only learns about their own.
function knifePhase(
  input: {
    rows: { id: number; game: string; holder: string }[];
    viewer: string;
    view: ReturnType<typeof asViewer>;
    finale: Finale;
    champions: Champion[];
    standing: number[];
  },
  { stage, result }: KnifeRound
) {
  const { rows, viewer, view, finale, champions, standing } = input;
  const { knife, moves } = finale.rounds[finale.rounds.length - 1];
  const playing = champions.some(({ person }) => person === viewer);

  // The games this round started with: the ones falling in the reveal are still on screen.
  const games = [...standing, ...(result?.fallen ?? [])];

  return {
    phase: 'knife' as const,
    games: rows.filter(({ id }) => games.includes(id)),
    lastRound: finale.rounds.length === MAX_ROUNDS,
    msLeft: stage.kind === 'over' ? 0 : stage.msLeft,
    // Null for someone who's only watching.
    youHold: playing ? (viewer === knife ? ('knife' as const) : ('rope' as const)) : null,
    yourPick: moves.find(({ person }) => person === viewer)?.game ?? null,
    // Everyone playing, and whether they've picked.
    players: champions.map(({ person }) => ({
      name: view.savedBy(person),
      picked: moves.some((move) => move.person === person)
    })),
    // Null until the reveal. ropes counts the ropes on each game before the cut.
    reveal: result && {
      ropes: games.map((game) => ({
        game,
        count: result.ropes.filter((rope) => rope.game === game).length
      })),
      cut: result.cut?.game ?? null,
      yourRopeCut: result.cut?.person === viewer,
      fallen: result.fallen
    }
  };
}

// Before the finale starts: waiting while anyone hasn't picked a champion yet, otherwise the lineup.
function lobbyPhase(
  session: CurrentSession,
  rows: { id: number; game: string; holder: string }[],
  waiting: Voter[]
) {
  if (waiting.length > 0) {
    return { phase: 'waiting' as const, setup: session, champions: rows, waiting };
  }
  return { phase: 'lineup' as const, setup: session, champions: rows, waiting };
}

// The latest round is over with more than one game standing: the games still in play, before the next round.
// nextRound is the round the Deal button starts.
function intermissionPhase(
  rows: { id: number; game: string; holder: string }[],
  standing: number[],
  nextRound: number
) {
  return {
    phase: 'intermission' as const,
    nextRound,
    remaining: rows.filter((row) => standing.includes(row.id))
  };
}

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

    const { votes, champions, games } = await lineupInputs(session.id);

    const order = finalists({ session, games, votes }, champions);

    await finaleStore().start(
      session.id,
      order.map(({ id, source }) => ({ game: id, source })),
      Date.now()
    );
    redirect(303, '/finale');
  },

  // Starts the next knife round with a random knife holder. The button sends the round it's starting, so a slow
  // second tap can't start the one after. A refused deal does nothing: the page reloads and shows what really happened.
  deal: async ({ request }) => {
    const now = Date.now();
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const [form, champions, finale] = await Promise.all([
      request.formData(),
      championStore().forSession(session.id),
      finaleStore().forSession(session.id)
    ]);
    if (!finale) redirect(303, '/finale');

    const { step } = replayFinale(finale, champions, now);
    if (step.kind === 'next-round' && step.number === Number(form.get('round'))) {
      const players = champions.map(({ person }) => person);
      const knife = players[Math.floor(Math.random() * players.length)];
      await finaleStore().startRound(session.id, step.number, knife, now);
    }
    redirect(303, '/finale');
  },

  // Picks a game in a knife round, or switches to it. Refused once the reveal starts, or if the game has already fallen.
  // Tapping the same game again changes nothing, so it can't make your rope the last one tied on.
  pick: async ({ request, locals }) => {
    // Taken first, so slow reads don't make a pick late.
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

    const { step, standing } = replayFinale(finale, champions, now);
    const picking = step.kind === 'knife' && step.round.stage.kind === 'picking';
    const playing = champions.some((champion) => champion.person === person);
    const round = finale.rounds.length;
    const already = finale.rounds[round - 1].moves.find((move) => move.person === person)?.game;

    const game = Number(form.get('game'));
    if (picking && playing && standing.includes(game) && game !== already) {
      await finaleStore().recordMove(session.id, round, { person, game, time: now });
    }
    redirect(303, '/finale');
  },

  // Saves the game on the trapdoor. Replays the finale first, so only the game that's up now can be saved, by someone allowed to.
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

    const { step } = replayFinale(finale, champions, now);
    const stage = step.kind === 'trapdoor' ? step.round.stage : null;

    const game = Number(form.get('game'));
    if (stage?.kind === 'up' && stage.game === game && stage.canSave.includes(person)) {
      await finaleStore().recordMove(session.id, 1, { person, game, time: now });
    }
    redirect(303, '/finale');
  }
};

// Each phase's data as its own shape, so the page can narrow on phase.
export type FinaleData = Awaited<ReturnType<typeof load>>;
