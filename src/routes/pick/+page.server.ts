import { redirect } from '@sveltejs/kit';
import { gameCatalog, selectIdentity, sessionStore, voteStore } from '#lib/wiring.server';
import { makeRecommendation } from '#lib/core/recommend';
import type { Choice } from '#lib/ports/votes';
import type { Actions, PageServerLoad } from './$types';

// Same cookie the hook sets for each browser's stored person id.
const PERSON_COOKIE = 'choosy_person';

export const load: PageServerLoad = async (event) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const person = await selectIdentity().whoIs(event);
  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const game = makeRecommendation({ person, session, games, votes });
  // Nothing left to suggest for this person: go see where the group landed.
  if (!game) redirect(303, '/leaders');
  return { setup: session, person, game };
};

// Records the yes or nope for the game on the form, then picks again.
export const actions: Actions = {
  default: async (event) => {
    const form = await event.request.formData();
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    await voteStore().record({
      session: session.id,
      person: event.cookies.get(PERSON_COOKIE) as string,
      game: Number(form.get('game')),
      choice: form.get('choice') as Choice
    });
    redirect(303, event.url.pathname);
  }
};
