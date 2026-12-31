import { error } from '@sveltejs/kit';
import { dev } from '$app/env';
import { fitsSetup, parseSetup } from '#lib/core/setup';
import {
  championStore,
  gameCatalog,
  peopleStore,
  sessionStore,
  voteStore
} from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

// Made-up players. Their ids are fixed, so every visit reuses the same people.
// hooks.server.ts lets each one act from their own address, e.g. test-ana.localhost.
const FAKE_PLAYERS = [
  { id: 'test-ana', name: 'Ana' },
  { id: 'test-ben', name: 'Ben' },
  { id: 'test-cleo', name: 'Cleo' },
  { id: 'test-dev', name: 'Dev' },
  { id: 'test-eli', name: 'Eli' },
  { id: 'test-fay', name: 'Fay' },
  { id: 'test-gus', name: 'Gus' },
  { id: 'test-hana', name: 'Hana' }
];

// Dev only. Each visit starts a new session where ?players= fake players have all sent a champion.
// It stops at the lineup, because the trapdoor's clock starts as soon as someone opens it.
export const load: PageServerLoad = async ({ url }) => {
  if (!dev) error(404);

  const setup = parseSetup({ players: url.searchParams.get('players') });
  const players = FAKE_PLAYERS.slice(0, setup.players);
  const games = (await gameCatalog().listGames()).filter((game) => fitsSetup(game, setup));
  if (games.length < players.length) error(500, 'Not enough games. Run pnpm db:seed:local first.');

  await Promise.all(players.map((player) => peopleStore().create(player)));
  const session = await sessionStore().create(setup);
  await Promise.all(
    players.map(async ({ id }, index) => {
      const game = games[index].id;
      await voteStore().record({ session: session, person: id, game, choice: 'yes' });
      await championStore().record(session, id, { game, kind: 'best' });
    })
  );

  const port = url.port ? `:${url.port}` : '';
  return {
    phones: players.map(({ id, name }) => ({
      id,
      name,
      src: `${url.protocol}//${id}.localhost${port}/finale`
    }))
  };
};
