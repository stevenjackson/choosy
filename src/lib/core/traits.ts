import type { GameSummary } from './game';
import { choiceOptions, choiceValueLabel } from './traits/choice';
import { playtimeOptions, playtimeValueLabel } from './traits/playtime';

export const TRAITS = {
  playtime: {
    kind: 'playtime',
    values: ['shorter', 'longer'],
    prompt: 'Shorter, longer?',
    labels: { shorter: 'Shorter', longer: 'Longer' },
    valueLabel: playtimeValueLabel
  },
  teamMode: {
    kind: 'choice',
    field: 'teamMode',
    label: 'Team Mode',
    values: ['co-op', 'teams', 'free-for-all'],
    missPenalty: 2,
    prompt: 'Another way?',
    labels: { 'co-op': 'Work together', teams: 'In teams', 'free-for-all': 'Free-for-all' },
    valueLabel(value: string) {
      return choiceValueLabel(this, value);
    }
  }
  //meanness: { kind: 'scale', label: 'Meanness', values: ['gentle', 'mild', 'pointed', 'mean', 'brutal'] },
  //deckBuilding: { kind: 'flag', label: 'Deck building' }
} as const;

// An answer offered for a trait.
// fits counts games that fit the session.
// left counts the unvoted ones.
export type TraitOptionFit<V extends string = string> = {
  value: V;
  fits: number;
  left: number;
};

export type TraitName = keyof typeof TRAITS;

// The answers a trait offers, from its TRAITS values.
type AnswerOf<K extends TraitName> = (typeof TRAITS)[K]['values'][number];

// A playtime trait's value is its minutes; a choice trait's value is one of its answers.
type ValueOf<K extends TraitName> = (typeof TRAITS)[K] extends { kind: 'playtime' }
  ? number
  : AnswerOf<K>;

export type TraitPrompt = {
  [K in TraitName]: { trait: K; value: ValueOf<K>; options: TraitOptionFit<AnswerOf<K>>[] };
}[TraitName];

export type TraitLabels = {
  value: string;
  prompt: string;
  options: { value: string; label: string; fits: number; left: number }[];
};

export function traitLabels(trait: TraitPrompt): TraitLabels {
  const config = TRAITS[trait.trait];
  const labels: Record<string, string> = config.labels;
  return {
    value: config.valueLabel(trait.value as never),
    prompt: config.prompt,
    options: trait.options.map((o) => ({
      value: o.value,
      label: labels[o.value],
      fits: o.fits,
      left: o.left
    }))
  };
}

// One answer a person can give about a trait. matches says whether a game lies in that answer.
type TraitMatcher = {
  value: string;
  matches: (game: GameSummary) => boolean;
};

export type TeamMode = AnswerOf<'teamMode'>;

// The answers that can be given about a trait of this game, read from its TRAITS entry.
export function traitOptions(trait: TraitName, game: GameSummary): TraitMatcher[] {
  const config = TRAITS[trait];
  switch (config.kind) {
    case 'playtime':
      return playtimeOptions(game);
    case 'choice':
      return choiceOptions(config, game);
  }
}

// export const promptFor(game: GameSummary, trait: keyof TRAITS) {
//   return {
//    trait: trait,
//    value: game[trait],
//    options: availableOptions<>('teamMode', game, pool, input.personId)
//   }
// }
