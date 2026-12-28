import type { GameSummary } from './game';
import { voteLikelihood } from './likelihood';
import { matchesFor } from './matches';
import { unvotedFits, type RecommendationInput } from './recommend';
import type { Vote } from './votes';

// Which end of this person's list the hunch comes from.
// 'yes' takes the game they're most likely to say Yes to. 'no' takes the one they're least likely to.
export type HunchDirection = 'yes' | 'no';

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

// The hunch for this person, from the games they haven't voted on. Null when none are left.
// Nothing is random: the same votes always give the same hunch.
export function createHunch(input: RecommendationInput, direction: HunchDirection): Hunch | null {
  const candidates = unvotedFits(input);
  if (candidates.length === 0) return null;

  const chances = chancesOfYes(input);
  const ranked = [...candidates].sort(
    (a, b) => (chances.get(b.id) ?? 0) - (chances.get(a.id) ?? 0) || a.name.localeCompare(b.name)
  );
  const picked = direction === 'yes' ? ranked[0] : ranked[ranked.length - 1];
  const chance = chances.get(picked.id) ?? 0;
  // Candidates carry everyone's votes for the game; the hunch only needs the game itself.
  const game = input.games.find((g) => g.id === picked.id) ?? picked;

  return { game, guess: chance >= EVEN ? 'yes' : 'no', chance };
}
