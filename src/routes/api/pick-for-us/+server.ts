import { json, error } from '@sveltejs/kit';
import { topSixByGroupFit } from '#lib/core/winner';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import type { RequestHandler } from './$types';

// Pick for us: the group's six best fits, and one of them chosen at random. The roll animates to that winner.
export const POST: RequestHandler = async () => {
  const session = await sessionStore().current();
  if (!session) error(401, 'No session');

  const [games, votes] = await Promise.all([
    gameCatalog().listGames(),
    voteStore().forSession(session.id)
  ]);

  const top = topSixByGroupFit({ session, games, votes });
  if (top.length === 0) error(409, 'No games fit');

  const winner = top[Math.floor(Math.random() * top.length)];
  return json({ games: top, winnerId: winner.id });
};
