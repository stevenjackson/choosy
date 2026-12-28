import type { GameSummary, Vote } from '#lib/core/game';

// A scale trait's steps, in order, e.g. playtime's setup time options or complexity's levels.
// A game's bucket is the smallest step that covers its value; past the last step, the last one.
export function scaleBucket(value: number, steps: readonly number[]): number {
  return steps.find((step) => step >= value) ?? steps[steps.length - 1];
}

// How many steps a game misses one scale answer by. 0 means it does what the answer asked.
// Shorter and Longer count from the first step past the answer's own bucket; Just right counts every step either way.
export function scaleMiss(
  candidate: number,
  said: number,
  answer: 'shorter' | 'longer' | 'just-right',
  steps: readonly number[]
): number {
  const c = steps.indexOf(candidate);
  const s = steps.indexOf(said);
  if (answer === 'just-right') return Math.abs(c - s);
  if (answer === 'shorter') return Math.max(0, c - s + 1);
  return Math.max(0, s - c + 1);
}

// A game's own value for a scale trait. Only the scale traits have a plain number on the game.
function scaleValue(name: string, game: GameSummary): number | undefined {
  return game[name as keyof GameSummary] as number | undefined;
}

// The answers about a game's scale: simpler or heavier than its own bucket. A game with no value has none.
export function scaleOptions(name: string, steps: readonly number[], game: GameSummary) {
  const own = scaleValue(name, game);
  if (own === undefined) return [];
  const ownBucket = scaleBucket(own, steps);
  const bucketOf = (other: GameSummary) => {
    const value = scaleValue(name, other);
    return value === undefined ? undefined : scaleBucket(value, steps);
  };
  return [
    {
      value: 'simpler',
      matches: (other: GameSummary) => (bucketOf(other) ?? Infinity) < ownBucket
    },
    {
      value: 'heavier',
      matches: (other: GameSummary) => (bucketOf(other) ?? -Infinity) > ownBucket
    }
  ];
}

// How far a game misses a scale answer, in steps. Simpler counts like Shorter and Heavier like Longer.
// A game with no value set misses by 0, since we don't know it's wrong.
export function calculateScaleMiss(
  name: string,
  steps: readonly number[],
  candidate: GameSummary,
  vote: Vote,
  games: GameSummary[]
): number {
  const value = scaleValue(name, candidate);
  const said = games.find((game) => game.id === vote.game);
  const saidValue = said && scaleValue(name, said);
  if (value === undefined || saidValue === undefined) return 0;
  const answer =
    vote.value === 'simpler' ? 'shorter' : vote.value === 'heavier' ? 'longer' : 'just-right';
  return scaleMiss(scaleBucket(value, steps), scaleBucket(saidValue, steps), answer, steps);
}
