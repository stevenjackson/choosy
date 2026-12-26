import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { makeRecommendation } from '#lib/core/recommend';
import type { Choice } from '#lib/ports/votes';
import type { FactName } from '#lib/core/facts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const recommendation = makeRecommendation({ personId: locals.personId, session, games, votes });
  // Nothing left to suggest for this person: go see where the group landed.
  if (!recommendation) redirect(303, '/leaders');
  return { setup: session, game: recommendation.game, facts: recommendation.facts };
};

// Records the yes or nope for the game on the form, then picks again.
export const actions: Actions = {
  choice: async (event) => {
    const form = await event.request.formData();
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    await voteStore().record({
      session: session.id,
      person: event.locals.personId,
      game: Number(form.get('game')),
      choice: form.get('choice') as Choice
    });
    redirect(303, event.url.pathname);
  },

  // Records an answer about one fact of the game on the form, then picks again.
  preference: async (event) => {
    const form = await event.request.formData();
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    await voteStore().recordPreference({
      session: session.id,
      person: event.locals.personId,
      game: Number(form.get('game')),
      fact: form.get('fact') as FactName,
      value: String(form.get('value'))
    });
    redirect(303, event.url.pathname);
  }
};
