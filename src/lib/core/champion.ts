import type { GameSummary } from './game';
import { fitFor, groupFit } from './matches';
import type { RecommendationInput } from './pool';
import { similarity } from './similarity';
import { personVotes } from './votes';

// A long shot must be less alike than this to the person's best match, from 0 to 1. A starting guess.
// On a shelf of 122 games it rules out about 19: roughly the same length, complexity and team mode.
const TOO_CLOSE = 0.5;

// The ids of the games this person said Nope to. An answer about one fact is never a Nope.
function nopedGames({ votes, personId }: RecommendationInput): Set<number> {
  return new Set(
    personVotes(votes, personId)
      .filter((vote) => vote.trait === null && vote.value === 'no')
      .map((vote) => vote.game)
  );
}

// The game that fits this person best, from their own votes only, leaving out the games in skip.
// It can be one they said Yes to, but never one they said Nope to.
// Null when no game is left to offer.
export function bestMatch(
  input: RecommendationInput,
  skip: GameSummary[] = []
): GameSummary | null {
  const hidden = nopedGames(input);
  for (const game of skip) hidden.add(game.id);
  return fitFor(input).find(({ game }) => !hidden.has(game.id))?.game ?? null;
}

// The game that fits the whole group best, leaving out this person's Nopes and the games in skip.
// Someone else's Nope only lowers a game's score. Null when no game is left to offer.
export function suitsEveryone(
  input: RecommendationInput,
  skip: GameSummary[] = []
): GameSummary | null {
  const hidden = nopedGames(input);
  for (const game of skip) hidden.add(game.id);
  return groupFit(input).find(({ game }) => !hidden.has(game.id))?.game ?? null;
}

// The best game this person hasn't voted on that's a different kind of evening from their best match.
// Ranked by their own fit plus the group's, each out of 1, so neither swamps the other.
// Null when nothing is different enough.
export function longShot(
  input: RecommendationInput,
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
  kind: 'best' | 'group' | 'long-shot';
  game: GameSummary;
};

// The card a champion was picked from: the game and which kind of card it was.
export type ChampionPick = { game: number; kind: ChampionCard['kind'] };

// "I'm easy": the person sends no champion. A name for null, so the case reads as a choice.
export type NoPick = null;

// One person's champion choice in a session. Only people who have chosen are listed.
export type Champion = { person: string; pick: ChampionPick | NoPick };

// The games this person can choose a champion from: up to three, all different, in the order they're shown.
// Fewer when a picker has nothing to offer, and none when no game is left.
// For "Deal three more", pass the games from the first deal as skip.
export function dealChampions(
  input: RecommendationInput,
  skip: GameSummary[] = []
): ChampionCard[] {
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
