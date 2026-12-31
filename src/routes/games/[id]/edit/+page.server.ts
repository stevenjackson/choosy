import { error, fail, redirect } from '@sveltejs/kit';
import { demo, freshGameCatalog } from '#lib/wiring.server';
import { changedTraits } from '#lib/core/game-changes';
import type { GameSummary } from '#lib/core/game';
import { TRAITS } from '#lib/core/traits';
import { parseChoice } from '#lib/core/traits/choice';
import type { Actions, PageServerLoad } from './$types';

// Finds one game in the catalog, or 404s. The page and the save both start here, so this also turns off editing in the demo.
const findGame = async (id: string): Promise<GameSummary> => {
  if (demo) error(404, 'No such game');

  const games = await freshGameCatalog().listGames();
  const game = games.find((candidate) => candidate.id === Number(id));
  if (!game) error(404, 'No such game');
  return game;
};

// A text form field, trimmed. Files and missing fields read as blank.
const parseString = (value: FormDataEntryValue | null): string =>
  typeof value === 'string' ? value.trim() : '';

type EditResult = { ok: true; game: GameSummary } | { ok: false; problem: string };

// Reads the submitted edit form into a full game, or the first problem with it as a message for the form.
const readEdit = (id: number, form: FormData): EditResult => {
  const name = parseString(form.get('name'));
  if (!name) return { ok: false, problem: 'Name is required.' };

  const game = {
    id,
    name,
    minPlayers: Number(form.get('minPlayers')),
    maxPlayers: Number(form.get('maxPlayers')),
    minMinutes: Number(form.get('minMinutes')),
    maxMinutes: Number(form.get('maxMinutes'))
  };

  const numbers = [game.minPlayers, game.maxPlayers, game.minMinutes, game.maxMinutes];
  if (numbers.some((value) => !Number.isInteger(value) || value < 0)) {
    return { ok: false, problem: 'Players and minutes must be whole numbers.' };
  }
  if (game.minPlayers > game.maxPlayers || game.minMinutes > game.maxMinutes) {
    return { ok: false, problem: 'Minimums cannot be more than maximums.' };
  }

  const teamMode = parseChoice(parseString(form.get('teamMode')), TRAITS.teamMode);
  if (!teamMode.ok) return { ok: false, problem: teamMode.problem };

  // Both are optional: blank means nobody has set it.
  const pitch = parseString(form.get('pitch'));
  const recommended = parseString(form.get('recommendedMinPlayers'));
  const recommendedMinPlayers = recommended === '' ? undefined : Number(recommended);
  if (
    recommendedMinPlayers !== undefined &&
    (!Number.isInteger(recommendedMinPlayers) || recommendedMinPlayers < 1)
  ) {
    return { ok: false, problem: 'Recommended players must be a whole number.' };
  }

  return {
    ok: true,
    game: { ...game, teamMode: teamMode.value, pitch: pitch || undefined, recommendedMinPlayers }
  };
};

export const load: PageServerLoad = async ({ params }) => {
  return { game: await findGame(params.id) };
};

export const actions: Actions = {
  // Saves only the fields that changed, as our own traits. Unchanged fields write nothing.
  default: async ({ params, request }) => {
    const original = await findGame(params.id);
    const form = await request.formData();

    const result = readEdit(original.id, form);
    if (!result.ok) return fail(400, { message: result.problem });

    await freshGameCatalog().saveTraits(original.id, changedTraits(original, result.game));
    redirect(303, '/games');
  }
};
