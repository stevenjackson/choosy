import { error, redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { traitsFor } from '#lib/core/recommend';
import type { Choice } from '#lib/ports/votes';
import type { TraitName } from '#lib/core/traits';
import type { Actions, PageServerLoad } from './$types';

// Shows one game. The trait being answered comes from the URL (?trait=playtime), so opening it keeps the same game.
export const load: PageServerLoad = async ({ params, url, locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const game = games.find((candidate) => candidate.id === Number(params.game));
  if (!game) error(404, 'No such game');

  const votes = await voteStore().forSession(session.id);
  const traits = traitsFor(game, { personId: locals.personId, session, games, votes });
  const requested = url.searchParams.get('trait');
  const openTrait = traits.find((trait) => trait.trait === requested)?.trait ?? null;
  return { setup: session, game, traits, openTrait };
};

export const actions: Actions = {
  // Records the yes or nope for this game, then picks again.
  choice: async (event) => {
    const form = await event.request.formData();
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    await voteStore().record({
      session: session.id,
      person: event.locals.personId,
      game: Number(event.params.game),
      choice: form.get('choice') as Choice
    });
    redirect(303, '/pick');
  },

  // Records an answer about one trait of this game. Just right stays on the game; anything else picks again.
  preference: async (event) => {
    const form = await event.request.formData();
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const game = Number(event.params.game);
    const value = form.get('value') as string;
    await voteStore().recordPreference({
      session: session.id,
      person: event.locals.personId,
      game,
      trait: form.get('trait') as TraitName,
      value
    });
    redirect(303, value === 'just-right' ? `/scout/${game}` : '/pick');
  }
};
