import type { GameCandidate, GameSummary } from './game';
import type { Guess } from './guesses';
import { voteLikelihood } from './likelihood';
import { matchesFor } from './matches';
import { unvotedFits, type RecommendationInput } from './recommend';
import type { Vote } from './votes';

export type Hunch = {
  game: GameSummary;
  // The yes or no to seal in the envelope: Yes when the chance is at least even.
  guess: 'yes' | 'no';
  // How likely a Yes is, from 0 to 1.
  chance: number;
};

// A guess is Yes at even odds or better.
const EVEN = 0.5;

// A Yes on a game, so the likelihood function can score it.
function yesVote(person: string, game: number): Vote {
  return { id: 'hunch', person, game, trait: null, value: 'yes', time: new Date(0) };
}

// How likely this person is to say Yes to each game they could be shown, from 0 to 1.
// Each game they might want (from matches) is weighed by how likely it is to get a Yes from that game.
function chancesOfYes(input: RecommendationInput): Map<number, number> {
  const { top } = matchesFor(input, Infinity);
  // top leaves out games they've already voted on, so scale the rest back up to a whole.
  const total = top.reduce((sum, { share }) => sum + share, 0);

  const chances = new Map<number, number>();
  for (const candidate of unvotedFits(input)) {
    const vote = yesVote(input.personId, candidate.id);
    const weighed = top.reduce(
      (sum, { game, share }) => sum + share * voteLikelihood(game, vote, input.games),
      0
    );
    chances.set(candidate.id, weighed / total);
  }
  return chances;
}

// The hunch for a game with its chance of Yes. Candidates carry everyone's votes; the hunch only needs the game.
function toHunch(input: RecommendationInput, candidate: GameCandidate, chance: number): Hunch {
  const game = input.games.find((g) => g.id === candidate.id) ?? candidate;
  return { game, guess: chance >= EVEN ? 'yes' : 'no', chance };
}

// The hunch for this person: the unvoted game whose chance of Yes is closest to confidence (0 to 1).
// 1 gives a sure thing, 0.5 a coin flip. Ties go to the game with the name that sorts first.
// Nothing is random: the same votes and confidence always give the same hunch.
export function createHunch(input: RecommendationInput, confidence: number): Hunch | null {
  const candidates = unvotedFits(input);
  if (candidates.length === 0) return null;

  const chances = chancesOfYes(input);
  const distance = (game: GameSummary) => Math.abs((chances.get(game.id) ?? 0) - confidence);
  const picked = [...candidates].sort(
    (a, b) => distance(a) - distance(b) || a.name.localeCompare(b.name)
  )[0];
  return toHunch(input, picked, chances.get(picked.id) ?? 0);
}

// The hunch for one specific game, with the same guess and chance createHunch would give it.
// Null when the game isn't one this person could be shown: it doesn't fit, or they've voted on it.
// Lets a page show the game picked earlier, and recompute its guess, without storing anything.
export function hunchForGame(input: RecommendationInput, gameId: number): Hunch | null {
  const candidate = unvotedFits(input).find((game) => game.id === gameId);
  if (!candidate) return null;
  return toHunch(input, candidate, chancesOfYes(input).get(gameId) ?? 0);
}

// The confidence for each hunch in a round, in order: a sure thing, then two that teach us more.
// The length of this array is how many hunches a person gets.
const HUNCH_CONFIDENCES: readonly number[] = [1, 0.6, 0.4];

// How many hunches a person gets in the round, so a page can show that many progress marks.
export const HUNCH_COUNT = HUNCH_CONFIDENCES.length;

// How many progress marks a page shows once this many guesses are taken and another hunch is still to come:
// the round's count, or one more than the guesses taken when they've asked for more (0/3, 3/4, 4/5).
export function hunchTotal(guesses: Guess[], person: string): number {
  const taken = guesses.filter((guess) => guess.person === person).length;
  return Math.max(HUNCH_COUNT, taken + 1);
}

export type NextHunchInput = RecommendationInput & { guesses: Guess[] };

// The next hunch for this person in the round: the confidence is picked by how many guesses they've had so far.
// Null only when no games are left to guess on.
export function nextHunch({ guesses, ...input }: NextHunchInput): Hunch | null {
  const taken = guesses.filter((guess) => guess.person === input.personId).length;
  // Past the round's own confidences, extra hunches are coin flips: the game they teach us the most about.
  const confidence: number = HUNCH_CONFIDENCES[taken] ?? EVEN;
  return createHunch(input, confidence);
}

// True when this person's Hunch round is over: they've had as many guesses as there are hunches,
// or there is no unvoted game left to guess on (nextHunch would give nothing).
export function hunchDone({ guesses, ...input }: NextHunchInput): boolean {
  const taken = guesses.filter((guess) => guess.person === input.personId).length;
  return taken >= HUNCH_CONFIDENCES.length || unvotedFits(input).length === 0;
}
