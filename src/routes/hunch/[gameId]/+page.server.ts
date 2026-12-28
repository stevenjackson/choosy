import { redirect } from '@sveltejs/kit';
import { gameCatalog, guessStore, sessionStore, voteStore } from '#lib/wiring.server';
import { hunchForGame } from '#lib/core/hunch';
import type { RecommendationInput } from '#lib/core/recommend';
import type { Choice } from '#lib/ports/votes';
import type { Actions, PageServerLoad } from './$types';

// Shows the hunch for one game. The guess stays sealed: it's recomputed here and sent back as hidden fields, not shown.
// Loading saves nothing.
export const load: PageServerLoad = async ({ params, locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: RecommendationInput = { personId: locals.personId, session, games, votes };

  const hunch = hunchForGame(input, Number(params.gameId));
  if (!hunch) redirect(303, '/pick');
  return { setup: session, hunch: { game: hunch.game, guess: hunch.guess, chance: hunch.chance } };
};

export const actions: Actions = {
  // Records the person's answer as a vote, and the sealed guess as a guess. Then picks again.
  answer: async (event) => {
    const form = await event.request.formData();
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const game = Number(event.params.gameId);
    const person = event.locals.personId;

    await voteStore().record({
      session: session.id,
      person,
      game,
      choice: form.get('choice') as Choice
    });
    await guessStore().record(session.id, {
      person,
      game,
      guess: form.get('guess') as Choice,
      chance: Number(form.get('chance'))
    });
    redirect(303, '/pick');
  }
};
