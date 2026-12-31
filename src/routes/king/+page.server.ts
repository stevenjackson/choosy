import { redirect } from '@sveltejs/kit';
import { championStore, gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { kingContenders } from '#lib/core/champion';
import type { PersonInput } from '#lib/core/input';
import type { Actions, PageServerLoad } from './$types';

const KING_GAMES = 5;

export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: PersonInput = { personId: locals.personId, session, games, votes };

  return {
    setup: session,
    contenders: kingContenders(input, KING_GAMES)
  };
};

export const actions: Actions = {
  // Taking the hill counts as a yes on the challenger. No redirect: the page keeps its place.
  take: async ({ request, locals }) => {
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const form = await request.formData();
    const game = Number(form.get('game'));
    if (!Number.isInteger(game) || game <= 0) return;

    await voteStore().record({ session: session.id, person: locals.personId, game, choice: 'yes' });
  },

  //crown the king
  crown: async ({ request, locals }) => {
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const form = await request.formData();
    const game = Number(form.get('game'));
    if (!Number.isInteger(game) || game <= 0) redirect(303, '/king');

    await championStore().record(session.id, locals.personId, { game, kind: 'hill' });
    redirect(303, '/winner');
  }
};
