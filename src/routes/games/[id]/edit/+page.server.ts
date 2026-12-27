import { error, fail, redirect } from '@sveltejs/kit';
import { gameCatalog } from '#lib/wiring.server';
import { changedTraits } from '#lib/core/game-changes';
import type { GameSummary } from '#lib/core/game';
import type { Actions, PageServerLoad } from './$types';

// Finds one game in the catalog, or 404s.
const findGame = async (id: string): Promise<GameSummary> => {
  const games = await gameCatalog().listGames();
  const game = games.find((candidate) => candidate.id === Number(id));
  if (!game) error(404, 'No such game');
  return game;
};

// The first problem with an edited game, as a message for the form, or null when it's valid.
const validationProblem = (game: GameSummary): string | null => {
  if (!game.name) return 'Name is required.';

  const numbers = [game.minPlayers, game.maxPlayers, game.minMinutes, game.maxMinutes];
  if (numbers.some((value) => !Number.isInteger(value) || value < 0)) {
    return 'Players and minutes must be whole numbers.';
  }
  if (game.minPlayers > game.maxPlayers || game.minMinutes > game.maxMinutes) {
    return 'Minimums cannot be more than maximums.';
  }
  return null;
};

export const load: PageServerLoad = async ({ params }) => {
  return { game: await findGame(params.id) };
};

export const actions: Actions = {
  // Saves only the fields that changed, as our own traits. Unchanged fields write nothing.
  default: async ({ params, request }) => {
    const original = await findGame(params.id);
    const form = await request.formData();
    const rawName = form.get('name');

    const updated: GameSummary = {
      id: original.id,
      name: typeof rawName === 'string' ? rawName.trim() : '',
      minPlayers: Number(form.get('minPlayers')),
      maxPlayers: Number(form.get('maxPlayers')),
      minMinutes: Number(form.get('minMinutes')),
      maxMinutes: Number(form.get('maxMinutes'))
    };

    const problem = validationProblem(updated);
    if (problem) return fail(400, { message: problem });

    await gameCatalog().saveTraits(original.id, changedTraits(original, updated));
    redirect(303, '/games');
  }
};
