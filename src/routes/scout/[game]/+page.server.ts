import { error, redirect } from '@sveltejs/kit';
import { gameCatalog, voteStore } from '#lib/wiring.server';
import { scoutShelf, traitsFor } from '#lib/core/scout';
import type { PersonInput } from '#lib/core/input';
import { unvotedFits } from '#lib/core/pool';
import { cardCount } from '#lib/core/votes';
import type { Choice } from '#lib/ports/votes';
import type { TraitName } from '#lib/core/traits';
import type { Actions, PageServerLoad } from './$types';

// The card count to stop at when they've asked for more games.
const parseUntil = (value: FormDataEntryValue | null) => Number(value) || 0;

// Where to go for the next game: more scouting when they've asked for it, otherwise pick decides.
const nextUrl = (until: number) => (until ? `/scout?until=${until}` : '/pick');

// Shows one game. The trait being answered comes from the URL (?trait=playtime), so opening it keeps the same game.
export const load: PageServerLoad = async ({ params, url, locals }) => {
  const { session } = locals;
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const game = games.find((candidate) => candidate.id === Number(params.game));
  if (!game) error(404, 'No such game');

  const votes = await voteStore().forSession(session.id);
  const input: PersonInput = { personId: locals.personId, session, games, votes };
  const traits = traitsFor(game, input);
  const requested = url.searchParams.get('trait');
  const openTrait = traits.find((trait) => trait.trait === requested)?.trait ?? null;

  const until = parseUntil(url.searchParams.get('until'));
  // Extra games still to come, this one included. Never more than there are games left to show. 0 in an ordinary round.
  // This game is counted on its own, because Just right is a vote on it that keeps it on screen.
  const others = unvotedFits(input).filter((candidate) => candidate.id !== game.id).length;
  const cards = cardCount(votes, locals.personId);
  const stopAt = Math.min(until, cards + others + 1);
  const extraLeft = Math.max(0, stopAt - cards);
  const shelf = scoutShelf(input).map((spine) => ({
    name: spine.game.name,
    standing: spine.standing
  }));
  return { setup: session, game, traits, openTrait, until, extraLeft, shelf };
};

export const actions: Actions = {
  // Records the yes or nope for this game, then picks again.
  choice: async (event) => {
    const form = await event.request.formData();
    const session = event.locals.session;
    if (!session) redirect(303, '/');

    await voteStore().record({
      session: session.id,
      person: event.locals.personId,
      game: Number(event.params.game),
      choice: form.get('choice') as Choice
    });
    redirect(303, nextUrl(parseUntil(form.get('until'))));
  },

  // Records an answer about one trait of this game. Just right stays on the game; anything else picks again.
  preference: async (event) => {
    const form = await event.request.formData();
    const session = event.locals.session;
    if (!session) redirect(303, '/');

    const game = Number(event.params.game);
    const value = form.get('value') as string;
    await voteStore().recordPreference({
      session: session.id,
      person: event.locals.personId,
      game,
      trait: form.get('trait') as TraitName,
      value
    });
    const until = parseUntil(form.get('until'));
    const sameGame = until ? `/scout/${game}?until=${until}` : `/scout/${game}`;
    redirect(303, value === 'just-right' ? sameGame : nextUrl(until));
  }
};
