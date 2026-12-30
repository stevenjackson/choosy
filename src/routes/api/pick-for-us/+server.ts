import { json, error } from '@sveltejs/kit';
import { topSixByGroupFit } from '#lib/core/winner';
import { gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import type { RequestHandler } from './$types';

// Pick for us: the group's six best fits, and one of them chosen at random. The roll animates to that winner.
// An optional body { skip: number[] } leaves those game ids out, for re-rolls.
export const POST: RequestHandler = async ({ request }) => {
  const session = await sessionStore().current();
  if (!session) error(401, 'No session');

  const body = (await request.json().catch(() => ({}))) as { skip?: unknown };
  const skipIds = Array.isArray(body.skip) ? body.skip.map(Number) : [];

  const [games, votes] = await Promise.all([
    gameCatalog().listGames(),
    voteStore().forSession(session.id)
  ]);

  const skip = games.filter((game) => skipIds.includes(game.id));
  const top = topSixByGroupFit({ session, games, votes }, skip);
  if (top.length === 0) error(409, 'No games fit');

  const winner = top[Math.floor(Math.random() * top.length)];
  return json({ games: top, winnerId: winner.id });
};
