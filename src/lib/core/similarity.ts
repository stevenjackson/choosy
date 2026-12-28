import type { GameSummary } from './game';
import { estimatedMinutes, TIME_OPTIONS } from './setup';
import { TRAITS } from './traits';
import { scaleBucket } from './traits/scale';

// How much each trait step or difference counts toward distance. From belief.py.
const WEIGHTS = { time: 0.7, complexity: 1.2, team: 2 } as const;

const steps: readonly number[] = TIME_OPTIONS;

// Where a game's play time sits in the time options, counting from the shortest.
const timeStep = (game: GameSummary) => steps.indexOf(scaleBucket(estimatedMinutes(game), steps));

// Unset values count as their scoring defaults, the same as scoring does.
const complexityOf = (game: GameSummary) => game.complexity ?? TRAITS.complexity.scoringDefault;
const teamModeOf = (game: GameSummary) => game.teamMode ?? TRAITS.teamMode.scoringDefault;

// How alike two games are, from 0 to 1. 1 means identical on play time, complexity and team mode.
export function similarity(a: GameSummary, b: GameSummary): number {
  const time = Math.abs(timeStep(a) - timeStep(b)) * WEIGHTS.time;
  const complexity = Math.abs(complexityOf(a) - complexityOf(b)) * WEIGHTS.complexity;
  const team = teamModeOf(a) === teamModeOf(b) ? 0 : WEIGHTS.team;
  return Math.exp(-(time + complexity + team) / 2);
}
