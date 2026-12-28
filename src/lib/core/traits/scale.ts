import type { GameSummary, Vote } from '#lib/core/game';

// What a scale trait needs to know: its steps in order, which answer words mean lower and higher,
// and how to read a game's value. A game with no value returns undefined.
export type ScaleConfig = {
  steps: readonly number[];
  answers: { lower: string; higher: string };
  valueOf: (game: GameSummary) => number | undefined;
  // The value scoring assumes for a game with no value set. Display and editing still show it blank.
  scoringDefault?: number;
};

// A scale trait's steps, in order, e.g. playtime's setup time options or complexity's levels.
// A game's bucket is the smallest step that covers its value; past the last step, the last one.
export function scaleBucket(value: number, steps: readonly number[]): number {
  return steps.find((step) => step >= value) ?? steps[steps.length - 1];
}

// How many steps a game misses one scale answer by. 0 means it does what the answer asked.
// Lower and Higher count from the first step past the answer's own bucket; Just right counts every step either way.
export function scaleMiss(
  candidate: number,
  said: number,
  answer: 'lower' | 'higher' | 'just-right',
  steps: readonly number[]
): number {
  const c = steps.indexOf(candidate);
  const s = steps.indexOf(said);
  if (answer === 'just-right') return Math.abs(c - s);
  if (answer === 'lower') return Math.max(0, c - s + 1);
  return Math.max(0, s - c + 1);
}

// The answers about a game's scale: lower or higher than its own bucket. A game with no value has none.
export function scaleOptions(config: ScaleConfig, game: GameSummary) {
  const own = config.valueOf(game);
  if (own === undefined) return [];
  const ownBucket = scaleBucket(own, config.steps);
  const bucketOf = (other: GameSummary) => {
    const value = config.valueOf(other);
    return value === undefined ? undefined : scaleBucket(value, config.steps);
  };
  return [
    {
      value: config.answers.lower,
      matches: (other: GameSummary) => (bucketOf(other) ?? Infinity) < ownBucket
    },
    {
      value: config.answers.higher,
      matches: (other: GameSummary) => (bucketOf(other) ?? -Infinity) > ownBucket
    }
  ];
}

// How far a game misses a scale answer, in steps. A game with no value set scores as scoringDefault; with none, it misses by 0, since we don't know it's wrong.
export function calculateScaleMiss(
  config: ScaleConfig,
  candidate: GameSummary,
  vote: Vote,
  games: GameSummary[]
): number {
  const value = config.valueOf(candidate) ?? config.scoringDefault;
  const said = games.find((game) => game.id === vote.game);
  const saidValue = said && (config.valueOf(said) ?? config.scoringDefault);
  if (value === undefined || saidValue === undefined) return 0;
  const answer =
    vote.value === config.answers.lower
      ? 'lower'
      : vote.value === config.answers.higher
        ? 'higher'
        : 'just-right';
  return scaleMiss(
    scaleBucket(value, config.steps),
    scaleBucket(saidValue, config.steps),
    answer,
    config.steps
  );
}
