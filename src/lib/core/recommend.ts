import type { GameCandidate, GameSummary } from './game';
import { fits, type RecommendationInput } from './pool';
import { personVotes } from './votes';
import { gameTraits, alternateOptions, type TraitPrompt } from './traits';

// TODO recommendedTraitsFor to keep list at 3ish
export function traitsFor(game: GameSummary, input: RecommendationInput): TraitPrompt[] {
  const pool = fits(input);
  const notVoted = (candidate: GameCandidate) =>
    personVotes(candidate.votes, input.personId).length === 0;

  const traits: TraitPrompt[] = [];
  for (const { trait, value } of gameTraits(game)) {
    // How many games each offered answer would move toward, and how many of those are unvoted.
    const options = alternateOptions(trait, game).map(({ value: answer, matches }) => {
      const fitting = pool.filter(matches);
      const left = fitting.filter(notVoted);
      return { value: answer, fits: fitting.length, left: left.length };
    });
    traits.push({ trait, value, options } as TraitPrompt);
  }
  return traits;
}
