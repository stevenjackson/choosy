import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { rankLeaders } from '#lib/core/leaders';
import type { PageServerLoad } from './$types';

// Top five games by Yes votes in the current session.
export const load: PageServerLoad = async () => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  return { setup: session, leaders: rankLeaders(votes, games) };
};
