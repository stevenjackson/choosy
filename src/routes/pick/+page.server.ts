import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import type { RecommendationInput } from '#lib/core/recommend';
import { nextScoutGame, scoutDone } from '#lib/core/scout';
import type { PageServerLoad } from './$types';

// Picks a game for this person and sends them to its page
export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: RecommendationInput = { personId: locals.personId, session, games, votes };

  // Scout first
  if (!scoutDone(input)) {
    const game = nextScoutGame(input)!;
    redirect(303, `/scout/${game.id}`);
  } else {
    redirect(303, '/leaders');
  }
};
