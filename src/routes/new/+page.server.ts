import { redirect } from '@sveltejs/kit';
import { gameCatalog, sessionStore } from '#lib/wiring.server';
import { countFitting, fitsSetup, parseSetup } from '#lib/core/setup';
import { pickShelf } from '#lib/core/shelf';
import type { Actions, PageServerLoad } from './$types';

// The setup is read from the query string, so it's shareable and the controls work without JavaScript.
export const load: PageServerLoad = async ({ url, locals }) => {
  const setup = parseSetup({
    players: url.searchParams.get('players'),
    time: url.searchParams.get('time'),
    party: url.searchParams.get('party'),
    noDice: url.searchParams.get('noDice'),
    shortSetup: url.searchParams.get('shortSetup')
  });
  const games = await gameCatalog().listGames();
  const shelf = pickShelf(games).map((game) => ({
    name: game.name,
    fits: fitsSetup(game, setup)
  }));
  // Lets the page notice when someone else starts a session while it's open.
  const { session } = locals;
  return { setup, fitCount: countFitting(games, setup), shelf, sessionId: session?.id ?? null };
};

// Starting records a session with this setup, then goes to the first pick.
// If someone else started one since this page was opened, it goes to the first pick in theirs instead.
export const actions: Actions = {
  default: async ({ request, url }) => {
    const setup = parseSetup({
      players: url.searchParams.get('players'),
      time: url.searchParams.get('time'),
      party: url.searchParams.get('party'),
      noDice: url.searchParams.get('noDice'),
      shortSetup: url.searchParams.get('shortSetup')
    });
    const openedWith = (await request.formData()).get('openedWith');
    await sessionStore().start(
      setup,
      typeof openedWith === 'string' && openedWith ? openedWith : null
    );
    redirect(303, '/pick');
  }
};
