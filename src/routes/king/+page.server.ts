import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { kingContenders } from '#lib/core/champion';
import type { PersonInput } from '#lib/core/input';
import type { PageServerLoad } from './$types';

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
