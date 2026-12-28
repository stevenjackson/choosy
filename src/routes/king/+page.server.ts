import { redirect } from '@sveltejs/kit';
import { sessionStore } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

// King of the hill starts with five games: one holds the hill, the other four are challengers.
const KING_GAMES = 5;

export const load: PageServerLoad = async () => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  return { setup: session, challengers: KING_GAMES - 1 };
};
