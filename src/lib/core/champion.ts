import type { GameSummary } from './game';
import { fitFor, groupFit } from './matches';
import type { PersonInput } from './input';
import { similarity } from './similarity';
import { personVotes } from './votes';

// A long shot must be less alike than this to the person's best match, from 0 to 1. A starting guess.
// On a shelf of 122 games it rules out about 19: roughly the same length, complexity and team mode.
const TOO_CLOSE = 0.5;

// The ids of the games this person said Nope to. An answer about one fact is never a Nope.
function nopedGames({ votes, personId }: PersonInput): Set<number> {
  return new Set(
    personVotes(votes, personId)
      .filter((vote) => vote.trait === null && vote.value === 'no')
      .map((vote) => vote.game)
  );
}

// The game that fits this person best, from their own votes only, leaving out the games in skip.
// It can be one they said Yes to, but never one they said Nope to.
// Null when no game is left to offer.
export function bestMatch(input: PersonInput, skip: GameSummary[] = []): GameSummary | null {
  const hidden = nopedGames(input);
  for (const game of skip) hidden.add(game.id);
  return fitFor(input).find(({ game }) => !hidden.has(game.id))?.game ?? null;
}

// The game that fits the whole group best, leaving out this person's Nopes and the games in skip.
// Someone else's Nope only lowers a game's score. Null when no game is left to offer.
export function suitsEveryone(input: PersonInput, skip: GameSummary[] = []): GameSummary | null {
  const hidden = nopedGames(input);
  for (const game of skip) hidden.add(game.id);
  return groupFit(input).find(({ game }) => !hidden.has(game.id))?.game ?? null;
}

// The best game this person hasn't voted on that's a different kind of evening from their best match.
// Ranked by their own fit plus the group's, each out of 1, so neither swamps the other.
// Null when nothing is different enough.
export function longShot(
  input: PersonInput,
  best: GameSummary,
  skip: GameSummary[] = []
): GameSummary | null {
  const hidden = new Set([
    ...personVotes(input.votes, input.personId).map((vote) => vote.game),
    ...skip.map((game) => game.id)
  ]);
  const own = fitFor(input);
  const group = new Map(groupFit(input).map(({ game, score }) => [game.id, score]));

  const ranked = own
    .filter(({ game }) => !hidden.has(game.id) && similarity(game, best) < TOO_CLOSE)
    .map(({ game, share }) => ({
      game,
      total: share / own[0].share + (group.get(game.id) ?? 0)
    }))
    .sort((a, b) => b.total - a.total || a.game.name.localeCompare(b.game.name));
  return ranked[0]?.game ?? null;
}

export type ChampionCard = {
  // Why this game was dealt: it fits them best, it fits the group best, or it's a long shot.
  kind: Exclude<ChampionKind, 'hill'>;
  game: GameSummary;
};

// Where a champion came from: the card it was dealt as, or the hill when king of the hill crowned it.
export type ChampionKind = 'best' | 'group' | 'long-shot' | 'hill';

// The game a person sent, and where it came from.
export type ChampionPick = { game: number; kind: ChampionKind };

// "I'm easy": the person sends no champion. A name for null, so the case reads as a choice.
export type NoPick = null;

// One person's champion choice in a session. Only people who have chosen are listed.
export type Champion = { person: string; pick: ChampionPick | NoPick };

// The games this person can choose a champion from: up to three, all different, in the order they're shown.
// Fewer when a picker has nothing to offer, and none when no game is left.
// For "Deal three more", pass the games from the first deal as skip.
export function dealChampions(input: PersonInput, skip: GameSummary[] = []): ChampionCard[] {
  const best = bestMatch(input, skip);
  // Best match has the loosest rules, so when it finds nothing the others won't either.
  if (!best) return [];
  const cards: ChampionCard[] = [{ kind: 'best', game: best }];

  const group = suitsEveryone(input, [...skip, best]);
  if (group) cards.push({ kind: 'group', game: group });

  const unlikely = longShot(input, best, [...skip, ...cards.map(({ game }) => game)]);
  if (unlikely) cards.push({ kind: 'long-shot', game: unlikely });

  return cards;
}

// The games a lone voter chooses between in king of the hill, weakest match first, so the strongest arrives last.
// Just over half are games they said Yes to, topped up with their best matches when there are too few.
// A Yes earns its place even when their other votes point away from it.
// The rest are their next best among games they haven't voted on, topped up with ones they have when those run out.
// Never one they said Nope to.
// Fewer than count when not enough games are left.
export function kingContenders(input: PersonInput, count: number): GameSummary[] {
  const noped = nopedGames(input);
  const own = personVotes(input.votes, input.personId);
  const votedOn = new Set(own.map((vote) => vote.game));
  const saidYes = new Set(
    own.filter((vote) => vote.trait === null && vote.value === 'yes').map((vote) => vote.game)
  );
  const ranked = fitFor(input)
    .map(({ game }) => game)
    .filter((game) => !noped.has(game.id));

  const bestCount = Math.ceil(count / 2);
  const yesFirst = [
    ...ranked.filter((game) => saidYes.has(game.id)),
    ...ranked.filter((game) => !saidYes.has(game.id))
  ];
  const best = new Set(yesFirst.slice(0, bestCount));
  const rest = ranked.filter((game) => !best.has(game));
  const unseenFirst = [
    ...rest.filter((game) => !votedOn.has(game.id)),
    ...rest.filter((game) => votedOn.has(game.id))
  ];
  const picked = new Set([...best, ...unseenFirst.slice(0, count - bestCount)]);
  return ranked.filter((game) => picked.has(game)).reverse();
}
