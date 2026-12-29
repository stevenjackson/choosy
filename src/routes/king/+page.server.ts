import { redirect } from '@sveltejs/kit';
import { championStore, gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { kingContenders } from '#lib/core/champion';
import type { PersonInput } from '#lib/core/input';
import type { Actions, PageServerLoad } from './$types';

const KING_GAMES = 10;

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

// Crowns the game left on the hill: it becomes this person's champion, kind "hill", and the winner page shows it.
export const actions: Actions = {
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
