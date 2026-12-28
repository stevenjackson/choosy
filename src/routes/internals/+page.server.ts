import { redirect } from '@sveltejs/kit';
import { gameCatalog, peopleStore, sessionStore, voteStore } from '#lib/wiring.server';
import { beliefsFor, type Belief } from '#lib/core/beliefs';
import type { GameSummary } from '#lib/core/game';
import { personVotes, type Vote } from '#lib/core/votes';
import { matchesFor } from '#lib/core/matches';
import { countFitting } from '#lib/core/setup';
import { gameTraits, traitLabels, TRAITS, type TraitName } from '#lib/core/traits';
import type { PageServerLoad } from './$types';

const FACT_NAMES: Record<TraitName, string> = {
  playtime: 'Length',
  complexity: 'Complexity',
  teamMode: 'Team mode'
};

// The likeliest values as text. Ties on a scale read as a range, e.g. '15 min to 1.5 hours'.
const bestLabel = ({ trait, best }: Belief): string | null => {
  if (best.length === 0) return null;
  const labels = best.map(({ label }) => label);
  if (TRAITS[trait].kind === 'scale' && labels.length > 1)
    return `${labels[0]} to ${labels.at(-1)}`;
  return labels.join(' or ');
};

// What a vote said, in the words the person tapped.
const voteLabel = ({ trait, value }: Vote): string => {
  if (trait === null) return value === 'yes' ? 'Yes' : 'Nope';
  if (value === 'just-right') return 'Just right';
  const labels: Record<string, string> = TRAITS[trait].labels;
  return labels[value] ?? value;
};

// The game's trait values as labels, e.g. ['1 hour', 'Medium', 'Work together'].
const factLabels = (game: GameSummary): string[] =>
  gameTraits(game).map((trait) => traitLabels({ ...trait, options: [] }).value);

// What the algorithm thinks each voter in the current session wants. Read-only, and shows everyone's votes.
export const load: PageServerLoad = async () => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  const [games, votes, names] = await Promise.all([
    gameCatalog().listGames(),
    voteStore().forSession(session.id),
    peopleStore().names()
  ]);
  const gameName = (id: number) => games.find((game) => game.id === id)?.name ?? `Game ${id}`;

  // Votes come oldest first, so voters are in the order they started.
  const personIds = [...new Set(votes.map((vote) => vote.person))];
  const voters = personIds.map((personId) => {
    const input = { personId, session, games, votes };
    const { top, gamesInPlay } = matchesFor(input);
    return {
      id: personId,
      name: names.get(personId) ?? 'Unknown',
      votes: personVotes(votes, personId).map((vote) => ({
        id: vote.id,
        game: gameName(vote.game),
        trait: vote.trait,
        label: voteLabel(vote)
      })),
      gamesInPlay,
      facts: beliefsFor(input).map((belief) => ({
        trait: belief.trait,
        options: belief.options,
        name: FACT_NAMES[belief.trait],
        best: bestLabel(belief),
        timesEven: belief.best[0]?.timesEven ?? null
      })),
      top: top.map(({ game, share }) => ({
        id: game.id,
        name: game.name,
        share,
        facts: factLabels(game)
      }))
    };
  });

  return {
    setup: { players: session.players, minutes: session.minutes },
    fitCount: countFitting(games, session),
    voters
  };
};
