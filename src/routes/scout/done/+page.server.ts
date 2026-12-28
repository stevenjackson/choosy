import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { matchesFor } from '#lib/core/matches';
import { scoutDone } from '#lib/core/scout';
import { fitsSetup } from '#lib/core/setup';
import type { RecommendationInput } from '#lib/core/recommend';
import type { PageServerLoad } from './$types';

// Interstitial after Scout: how many games are left for this person, out of how many fit the session at the start.
export const load: PageServerLoad = async ({ locals }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: RecommendationInput = { personId: locals.personId, session, games, votes };
  if (!scoutDone(input)) redirect(303, '/pick');

  return {
    gamesLeft: Math.round(matchesFor(input).gamesInPlay),
    gamesStart: games.filter((game) => fitsSetup(game, session)).length
  };
};
