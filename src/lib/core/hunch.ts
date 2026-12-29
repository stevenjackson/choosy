import type { GameCandidate, GameSummary } from './game';
import type { Guess } from './guesses';
import { voteLikelihood } from './likelihood';
import { expectedGamesLeft, fitFor } from './matches';
import { nudgeMiss } from './nudges';
import { unvotedFits, type RecommendationInput } from './pool';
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
// Each game they might want is weighed by how likely it is to get a Yes from that game.
// That includes games they've voted on: liking three co-ops says a lot about a fourth.
function chancesOfYes(input: RecommendationInput): Map<number, number> {
  const wanted = fitFor(input);
  return new Map(
    unvotedFits(input).map((candidate) => {
      const vote = yesVote(input.personId, candidate.id);
      const chance = wanted.reduce(
        (sum, { game, share }) => sum + share * voteLikelihood(game, vote, input.games),
        0
      );
      return [candidate.id, chance];
    })
  );
}

// The hunch for a game with its chance of Yes. Candidates carry everyone's votes; the hunch only needs the game.
function toHunch(input: RecommendationInput, candidate: GameCandidate, chance: number): Hunch {
  const game = input.games.find((g) => g.id === candidate.id) ?? candidate;
  return { game, guess: chance >= EVEN ? 'yes' : 'no', chance };
}

// What a hunch is for. 'sure' tests what we've learned, with the game we're surest they'd say Yes to.
// The others are to learn more: the most informative game that leans Yes, that leans No, or either way.
export type HunchAim = 'sure' | 'leans-yes' | 'leans-no' | 'either';

// The hunch for this person: the unvoted game that best suits the aim.
// Only considers the games that miss the nudges by the least, such as those that suit the player count.
// When no game leans the way we want, takes the most informative one, whichever way it leans.
// Nothing is random: the same votes and aim always give the same hunch. Ties go to the name that sorts first.
export function createHunch(input: RecommendationInput, aim: HunchAim): Hunch | null {
  const unvoted = unvotedFits(input);
  if (unvoted.length === 0) return null;

  const leastMiss = Math.min(...unvoted.map((game) => nudgeMiss(game, input)));
  const candidates = unvoted.filter((game) => nudgeMiss(game, input) === leastMiss);

  const chances = chancesOfYes(input);
  const chanceOf = (game: GameSummary) => chances.get(game.id) ?? 0;
  const leaning = candidates.filter((game) => {
    if (aim === 'leans-yes') return chanceOf(game) >= EVEN;
    if (aim === 'leans-no') return chanceOf(game) < EVEN;
    return true;
  });

  // Lower is better.
  const score = (game: GameSummary) =>
    aim === 'sure' ? -chanceOf(game) : expectedGamesLeft(input, game.id);
  const [picked] = (leaning.length > 0 ? leaning : candidates)
    .map((game) => ({ game, score: score(game) }))
    .sort((a, b) => a.score - b.score || a.game.name.localeCompare(b.game.name));
  return toHunch(input, picked.game, chanceOf(picked.game));
}

// The hunch for one specific game, with the same guess and chance createHunch would give it.
// Null when the game isn't one this person could be shown: it doesn't fit, or they've voted on it.
// Lets a page show the game picked earlier, and recompute its guess, without storing anything.
export function hunchForGame(input: RecommendationInput, gameId: number): Hunch | null {
  const candidate = unvotedFits(input).find((game) => game.id === gameId);
  if (!candidate) return null;
  return toHunch(input, candidate, chancesOfYes(input).get(gameId) ?? 0);
}

// The aim of each hunch in a round, in order: a sure thing, then two that teach us more.
// The length of this array is how many hunches a person gets.
const HUNCH_AIMS: readonly HunchAim[] = ['sure', 'leans-yes', 'leans-no'];

// How many hunches a person gets in the round, so a page can show that many progress marks.
export const HUNCH_COUNT = HUNCH_AIMS.length;

// How many progress marks a page shows once this many guesses are taken and another hunch is still to come:
// the round's count, or one more than the guesses taken when they've asked for more (0/3, 3/4, 4/5).
export function hunchTotal(guesses: Guess[], person: string): number {
  const taken = guesses.filter((guess) => guess.person === person).length;
  return Math.max(HUNCH_COUNT, taken + 1);
}

export type NextHunchInput = RecommendationInput & { guesses: Guess[] };

// The next hunch for this person in the round: the aim is picked by how many guesses they've had so far.
// Null only when no games are left to guess on.
export function nextHunch({ guesses, ...input }: NextHunchInput): Hunch | null {
  const taken = guesses.filter((guess) => guess.person === input.personId).length;
  // Past the round's own aims, extra hunches are whichever game teaches us the most.
  return createHunch(input, HUNCH_AIMS[taken] ?? 'either');
}

// True when this person's Hunch round is over: they've had as many guesses as there are hunches,
// or there is no unvoted game left to guess on (nextHunch would give nothing).
export function hunchDone({ guesses, ...input }: NextHunchInput): boolean {
  const taken = guesses.filter((guess) => guess.person === input.personId).length;
  return taken >= HUNCH_AIMS.length || unvotedFits(input).length === 0;
}
