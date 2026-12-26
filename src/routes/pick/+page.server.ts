import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { makeRecommendation } from '#lib/core/recommend';
import type { PageServerLoad } from './$types';

// Picks a game for this person and sends them to its page
export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const recommendation = makeRecommendation({ personId: locals.personId, session, games, votes });
  // Nothing left to suggest for this person: go see where the group landed.
  if (!recommendation) redirect(303, '/leaders');
  redirect(303, `/pick/${recommendation.game.id}`);
};
