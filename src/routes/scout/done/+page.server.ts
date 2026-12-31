import { redirect } from '@sveltejs/kit';
import { gameCatalog, voteStore } from '#lib/wiring.server';
import { matchesFor } from '#lib/core/matches';
import { scoutDone } from '#lib/core/scout';
import { fitsSetup } from '#lib/core/setup';
import type { PersonInput } from '#lib/core/input';
import { unvotedFits } from '#lib/core/pool';
import { cardCount } from '#lib/core/votes';
import type { PageServerLoad } from './$types';

// How many extra games to offer at a time.
const EXTRA_GAMES = 3;

// Interstitial after Scout: how many games are left for this person, out of how many fit the session at the start.
export const load: PageServerLoad = async ({ locals }) => {
  const { session } = locals;
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: PersonInput = { personId: locals.personId, session, games, votes };
  if (!scoutDone(input)) redirect(303, '/pick');

  // Fewer when that's all there is left to show. 0 when they've voted on every game that fits.
  const extraGames = Math.min(EXTRA_GAMES, unvotedFits(input).length);

  return {
    extraGames,
    // The card count Scout stops at if they take the extra games.
    until: cardCount(votes, locals.personId) + extraGames,
    gamesLeft: Math.round(matchesFor(input).gamesInPlay),
    gamesStart: games.filter((game) => fitsSetup(game, session)).length
  };
};
