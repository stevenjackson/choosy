import { redirect } from '@sveltejs/kit';
import { gameCatalog, voteStore } from '#lib/wiring.server';
import { nextScoutGame } from '#lib/core/scout';
import type { PersonInput } from '#lib/core/input';
import { cardCount } from '#lib/core/votes';
import type { PageServerLoad } from './$types';

// Sends the person to the next game to scout. Pick decides whether scouting is needed at all.
export const load: PageServerLoad = async ({ locals, url }) => {
  const { session } = locals;
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: PersonInput = { personId: locals.personId, session, games, votes };

  // 0 when missing or not a number: an ordinary round, where pick decides when to stop.
  const until = Number(url.searchParams.get('until')) || 0;
  if (until && cardCount(votes, locals.personId) >= until) redirect(303, '/pick');

  const game = nextScoutGame(input);
  if (!game) redirect(303, '/pick');
  redirect(303, until ? `/scout/${game.id}?until=${until}` : `/scout/${game.id}`);
};
