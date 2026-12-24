import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore } from '#lib/wiring.server';
import { countFitting, fitsSetup, parseSetup } from '#lib/core/setup';
import { pickShelf } from '#lib/core/shelf';
import type { Actions, PageServerLoad } from './$types';

// The setup is read from the query string, so it's shareable and the controls work without JavaScript.
export const load: PageServerLoad = async ({ url }) => {
  const setup = parseSetup({
    players: url.searchParams.get('players'),
    time: url.searchParams.get('time')
  });
  const games = await gameCatalog().listGames();
  const shelf = pickShelf(games).map((game) => ({
    name: game.name,
    fits: fitsSetup(game, setup)
  }));
  return { setup, fitCount: countFitting(games, setup), shelf };
};

// Starting records a session with this setup, then goes to the first pick.
export const actions: Actions = {
  default: async ({ url, cookies }) => {
    const setup = parseSetup({
      players: url.searchParams.get('players'),
      time: url.searchParams.get('time')
    });
    const id = await sessionStore().create(setup);
    // The session is the most recent one on this device, so the cookie is replaced each time.
    cookies.set('session', id, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: url.protocol === 'https:',
      maxAge: 60 * 60 * 24 * 30
    });
    redirect(303, '/pick');
  }
};
