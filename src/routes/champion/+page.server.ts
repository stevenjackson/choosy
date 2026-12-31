import { redirect } from '@sveltejs/kit';
import { championStore, gameCatalog, sessionStore, voteStore } from '#lib/wiring.server';
import { dealChampions } from '#lib/core/champion';
import type { PersonInput } from '#lib/core/input';
import type { ChampionPick, NoPick } from '#lib/core/champion';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: PersonInput = { personId: locals.personId, session, games, votes };

  // Games already dealt, from earlier "Deal three more" taps, carried in the URL as ids.
  const seen = parseIds(url.searchParams.get('skip'));
  const skip = games.filter((game) => seen.includes(game.id));

  return { setup: session, seen, champions: dealChampions(input, skip) };
};

// Comma-separated game ids from a URL or form, e.g. "3,17,40". Anything that isn't a whole number is dropped.
function parseIds(raw: string | null): number[] {
  return (raw ?? '')
    .split(',')
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);
}

// Saves the champion the person picked. No game means "I'm easy". Nothing is checked against the deal.
export const actions: Actions = {
  submit: async ({ request, locals }) => {
    const session = await sessionStore().current();
    if (!session) redirect(303, '/');

    const form = await request.formData();
    const game = form.get('game');
    const pick: ChampionPick | NoPick = game
      ? { game: Number(game), kind: form.get('kind') as ChampionPick['kind'] }
      : null;

    await championStore().record(session.id, locals.personId, pick);
    // Picking a champion counts as a yes on that game. "I'm easy" records no vote.
    if (pick) {
      await voteStore().record({
        session: session.id,
        person: locals.personId,
        game: pick.game,
        choice: 'yes'
      });
    }
    redirect(303, '/finale');
  },

  // Deals three more, skipping every game shown so far. The ids travel in the URL.
  redeal: async ({ request }) => {
    const form = await request.formData();
    const raw = form.get('seen');
    const seen = parseIds(typeof raw === 'string' ? raw : null);
    redirect(303, `/champion?skip=${seen.join(',')}`);
  }
};
