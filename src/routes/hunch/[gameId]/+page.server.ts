import { redirect } from '@sveltejs/kit';
import { gameCatalog, guessStore, voteStore } from '#lib/wiring.server';
import { hunchForGame, hunchTotal } from '#lib/core/hunch';
import { beliefsFor, bestLabel } from '#lib/core/beliefs';
import type { PersonInput } from '#lib/core/input';
import { personVotes } from '#lib/core/votes';
import { gameLine } from '#lib/core/traits';
import type { Choice } from '#lib/ports/votes';
import type { Actions, PageServerLoad } from './$types';

// The likeliest value for each trait that has one, as short tags, e.g. ['Work together', 'Medium', '30 min'].
// Null while no trait has a clear favourite, so the page can hide it.
const beliefTags = (input: PersonInput): string[] | null => {
  const tags = beliefsFor(input)
    .map(bestLabel)
    .filter((label): label is string => label !== null);
  return tags.length ? tags : null;
};

// Shows the hunch for one game. The guess stays sealed: it's recomputed here and sent back as hidden fields, not shown.
// Loading saves nothing.
export const load: PageServerLoad = async ({ params, locals }) => {
  const { session } = locals;
  if (!session) redirect(303, '/');

  const games = await gameCatalog().listGames();
  const votes = await voteStore().forSession(session.id);
  const input: PersonInput = { personId: locals.personId, session, games, votes };

  const hunch = hunchForGame(input, Number(params.gameId));
  if (!hunch) redirect(303, '/pick');

  // One mark per envelope already answered: true when the guess matched the person's Yes or No.
  const guesses = await guessStore().forPerson(session.id, locals.personId);
  const marks = guesses.map((guess) => {
    const vote = personVotes(votes, locals.personId).find(
      (candidate) => candidate.game === guess.game && candidate.trait === null
    );
    return vote?.value === guess.guess;
  });

  return {
    setup: session,
    hunch: {
      game: hunch.game,
      line: gameLine(hunch.game),
      guess: hunch.guess,
      chance: hunch.chance
    },
    belief: beliefTags(input),
    marks,
    total: hunchTotal(guesses, locals.personId)
  };
};

export const actions: Actions = {
  // Records the person's answer as a vote, and the sealed guess as a guess. Returns both so the page can open the envelope.
  // Stays on this game: "Next envelope" picks again.
  answer: async (event) => {
    const form = await event.request.formData();
    const session = event.locals.session;
    if (!session) redirect(303, '/');

    const game = Number(event.params.gameId);
    const person = event.locals.personId;
    const choice = form.get('choice') as Choice;
    const guess = form.get('guess') as Choice;

    await voteStore().record({
      session: session.id,
      person,
      game,
      choice
    });
    await guessStore().record(session.id, {
      person,
      game,
      guess,
      chance: Number(form.get('chance'))
    });
    return { choice, guess };
  }
};
