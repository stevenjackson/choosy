import type { GameSummary } from './game';
import { voteLikelihood } from './likelihood';
import type { PersonInput } from './input';
import { TRAITS, type TraitName } from './traits';
import { personVotes } from './votes';

export type BeliefOption = {
  label: string;
  // How likely the person wants this value, from 0 to 1. A trait's options add up to 1, and start equal.
  share: number;
  // The share as a multiple of an even split: 1 is what we'd say with no votes, 2 is twice that.
  // Unlike the share, it means the same thing whether a trait has 3 options or 9.
  timesEven: number;
};

export type Belief = {
  trait: TraitName;
  // Every value the person could want in this session, in the trait's own order.
  options: BeliefOption[];
  // The likeliest option, with any that tie with it. Empty while they're all still close to even.
  best: BeliefOption[];
};

// How many times likelier the best option must be than the worst before we've learned anything. A starting guess.
const LEARNED_RATIO = 1.5;

type Ideal = { game: GameSummary; labels: Record<TraitName, string> };

// An imaginary shelf holding one game for every combination of trait values.
// Using it instead of the real shelf means the games we happen to own say nothing about what a person wants.
function imaginaryShelf(maxMinutes: number): Ideal[] {
  const { playtime, complexity, teamMode } = TRAITS;
  return playtime.steps
    .filter((minutes) => minutes <= maxMinutes)
    .flatMap((minutes) =>
      complexity.steps.flatMap((step) =>
        teamMode.values.map((mode) => ({
          game: {
            id: -1,
            name: 'Imaginary',
            minPlayers: 1,
            maxPlayers: 1,
            minMinutes: minutes,
            maxMinutes: minutes,
            // The middle of the step: steps are 1 apart and named by their top value.
            complexity: step - 0.5,
            teamMode: mode
          },
          labels: {
            playtime: playtime.valueLabel(minutes),
            complexity: complexity.valueLabel(step),
            teamMode: teamMode.valueLabel(mode)
          }
        }))
      )
    );
}

// Shares closer than this are a tie. Only covers rounding in the sums.
const TIE = 1e-9;

// The likeliest options, if they stand out from the least likely one.
// Not compared with an even split: ruling out one length of five is a real answer, but barely lifts the other four.
function learnedOptions(options: BeliefOption[]): BeliefOption[] {
  const shares = options.map(({ share }) => share);
  const highest = Math.max(...shares);
  if (highest < LEARNED_RATIO * Math.min(...shares)) return [];
  return options.filter(({ share }) => highest - share < TIE);
}

// The likeliest values for one trait as text, or null while none stands out yet.
// Ties on a scale read as a range, e.g. '15 min to 1.5 hours'.
export function bestLabel({ trait, best }: Belief): string | null {
  if (best.length === 0) return null;
  const labels = best.map(({ label }) => label);
  if (TRAITS[trait].kind === 'scale' && labels.length > 1)
    return `${labels[0]} to ${labels.at(-1)}`;
  return labels.join(' or ');
}

// What this person seems to want from each trait, from their own votes only.
// An answer about one trait moves only that trait.
// A Yes or Nope moves them all, since we don't know which one mattered.
export function beliefsFor({ personId, session, games, votes }: PersonInput): Belief[] {
  const own = personVotes(votes, personId);
  const weighed = imaginaryShelf(session.minutes).map(({ game, labels }) => ({
    labels,
    weight: own.reduce((product, vote) => product * voteLikelihood(game, vote, games), 1)
  }));
  const total = weighed.reduce((sum, { weight }) => sum + weight, 0);

  return (Object.keys(TRAITS) as TraitName[]).map((trait) => {
    const weights = new Map<string, number>();
    for (const { labels, weight } of weighed) {
      weights.set(labels[trait], (weights.get(labels[trait]) ?? 0) + weight);
    }
    const options = [...weights].map(([label, weight]) => {
      const share = weight / total;
      return { label, share, timesEven: share * weights.size };
    });
    return { trait, options, best: learnedOptions(options) };
  });
}
