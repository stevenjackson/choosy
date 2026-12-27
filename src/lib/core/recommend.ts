import type { GameCandidate, GameSummary, Vote } from './game';
import { fitsSetup, type Setup } from './setup';
import {
  TRAITS,
  type TeamMode,
  type TraitDirection,
  type TraitName,
  type TraitOption,
  type TraitPrompt
} from './traits';
import {
  estimatedMinutes,
  playtimeBucket,
  TIME_OPTIONS,
  type PlaytimeOption
} from './traits/playtime';

// Should delegate
// The answers that can be given about a trait of this game.
export function optionsOf(trait: TraitName, game: GameSummary): TraitOption[] {
  switch (trait) {
    case 'playtime': {
      const own = playtimeBucket(game);
      return [
        { value: 'shorter', direction: -1, matches: (other) => playtimeBucket(other) < own },
        { value: 'longer', direction: 1, matches: (other) => playtimeBucket(other) > own }
      ];
    }
    //should be a choice specific branch
    case 'teamMode':
      return TRAITS.teamMode.values
        .filter((value) => value !== game.teamMode)
        .map((value) => ({ value, matches: (other) => other.teamMode === value }));
  }
}

// Which answers to offer, and how many games each one would move toward.
export function availableOptions<V extends string = string>(
  trait: TraitName,
  game: GameSummary,
  candidates: GameCandidate[],
  personId: string
): TraitDirection<V>[] {
  const notVoted = (game: GameCandidate) => !game.votes.some((vote) => vote.person === personId);
  return optionsOf(trait, game).map(({ value, direction, matches }) => {
    const fits = candidates.filter(matches);
    const left = fits.filter(notVoted);
    return { value: value as V, direction, fits: fits.length, left: left.length };
  });
}

export type RecommendationInput = {
  personId: string;
  session: Setup;
  games: GameSummary[];
  votes: Vote[];
};

// The games this person could still be shown: they fit the session and they haven't voted on them.
export function unvotedFits(input: RecommendationInput): GameCandidate[] {
  return fits(input).filter((game) => !game.votes.some((vote) => vote.person === input.personId));
}

export function fits({ session, games, votes }: RecommendationInput): GameCandidate[] {
  return games
    .filter((game) => fitsSetup(game, session))
    .map((game) => ({ ...game, votes: votes.filter((vote) => vote.game === game.id) }));
}

// maybe should own, certainly should delegate
export function traitsFor(game: GameSummary, input: RecommendationInput): TraitPrompt[] {
  const pool = fits(input);
  const traits: TraitPrompt[] = [
    {
      trait: 'playtime',
      value: estimatedMinutes(game),
      options: availableOptions<PlaytimeOption>('playtime', game, pool, input.personId)
    }
  ];
  // Team mode only when the game has one set.
  if (game.teamMode) {
    traits.push({
      trait: 'teamMode',
      value: game.teamMode,
      options: availableOptions<TeamMode>('teamMode', game, pool, input.personId)
    });
  }
  return traits;
}

// should not own, playtime should probably have it's own "trait" file
// How many setup time steps a game misses one playtime answer by. 0 means it does what the answer asked.
// Shorter and Longer count from the first step past the answer's own bucket; Just right counts every step either way.
// Votes that aren't playtime answers are never missed.
function playtimeMiss(candidate: GameSummary, vote: Vote, games: GameSummary[]): number {
  if (vote.trait !== 'playtime') return 0;
  const said = games.find((game) => game.id === vote.game);
  if (!said) return 0;
  const options = TIME_OPTIONS as readonly number[];
  const c = options.indexOf(playtimeBucket(candidate));
  const s = options.indexOf(playtimeBucket(said));
  if (vote.value === 'just-right') return Math.abs(c - s);
  const move = optionsOf('playtime', candidate).find((option) => option.value === vote.value);
  if (move?.direction === undefined) return 0;
  return Math.max(0, move.direction * (s - c) + 1);
}

//should not own - this should be generizable as a calculateChoiceMiss function
// How far a game misses one team mode answer. 0 when it has the answered mode, half the penalty when it has none set, the full penalty when it has a different one.
// Votes that aren't team mode answers are never missed.
function teamModeMiss(candidate: GameSummary, vote: Vote): number {
  if (vote.trait !== 'teamMode') return 0;
  if (candidate.teamMode === vote.value) return 0;
  if (candidate.teamMode === undefined) return TRAITS.teamMode.missPenalty / 2;
  return TRAITS.teamMode.missPenalty;
}

//should OWN
// This person's votes, oldest first.
function ownVotes({ personId, votes }: RecommendationInput): Vote[] {
  return votes
    .filter((vote) => vote.person === personId)
    .sort((a, b) => a.time.getTime() - b.time.getTime());
}

//should OWN
// How far a game misses all of this person's trait answers, added up across every trait.
function totalMiss(candidate: GameSummary, mine: Vote[], games: GameSummary[]): number {
  return mine.reduce(
    (sum, vote) => sum + playtimeMiss(candidate, vote, games) + teamModeMiss(candidate, vote),
    0
  );
}

//should OWN
// Every game this person could be shown next, best tier first. Games in the same tier are equally good.
// Missing the latest vote by less always wins; the total miss across all their votes breaks ties.
export function recommendationTiers(input: RecommendationInput): GameCandidate[][] {
  const mine = ownVotes(input);
  const latest = mine.slice(-1);
  const scored = unvotedFits(input)
    .map((game) => ({
      game,
      latestMiss: totalMiss(game, latest, input.games),
      totalMiss: totalMiss(game, mine, input.games)
    }))
    .sort((a, b) => a.latestMiss - b.latestMiss || a.totalMiss - b.totalMiss);

  const tiers = new Map<string, GameCandidate[]>();
  for (const { game, latestMiss, totalMiss } of scored) {
    const key = `${latestMiss}/${totalMiss}`;
    tiers.set(key, [...(tiers.get(key) ?? []), game]);
  }
  return [...tiers.values()];
}

//should OWN
// Picks at random from the best tier. Null once this person has voted on every game that fits.
export function makeRecommendation(
  input: RecommendationInput,
  random: () => number = Math.random
): GameCandidate | null {
  const [best] = recommendationTiers(input);
  if (!best) return null;
  return best[Math.floor(random() * best.length)];
}
