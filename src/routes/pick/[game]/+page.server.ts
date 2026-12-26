import { error, redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { factsFor, recommendationPool } from '#lib/core/recommend';
import type { Choice } from '#lib/ports/votes';
import type { FactName } from '#lib/core/facts';
import type { Actions, PageServerLoad } from './$types';

// Shows one game. The fact being answered comes from the URL (?fact=playtime), so opening it keeps the same game.
export const load: PageServerLoad = async ({ params, locals, url }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const game = games.find((candidate) => candidate.id === Number(params.game));
  if (!game) error(404, 'No such game');

  const votes = await voteStore().forSession(session.id);
  const facts = factsFor(
    game,
    recommendationPool({ personId: locals.personId, session, games, votes })
  );
  const requested = url.searchParams.get('fact');
  const openFact = facts.find((fact) => fact.fact === requested)?.fact ?? null;
  return { setup: session, game, facts, openFact };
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

  // Records an answer about one fact of this game. Just right stays on the game; anything else picks again.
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
      fact: form.get('fact') as FactName,
      value
    });
    redirect(303, value === 'just-right' ? `/pick/${game}` : '/pick');
  }
};
