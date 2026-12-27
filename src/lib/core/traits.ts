import type { GameSummary } from './game';
import { playtimeBucket } from './traits/playtime';
import { timeLabel } from './setup';

export const TRAITS = {
  playtime: {
    kind: 'playtime',
    values: ['shorter', 'longer'],
    prompt: 'Shorter, longer?',
    labels: { shorter: 'Shorter', longer: 'Longer' }
  },
  teamMode: {
    kind: 'choice',
    field: 'teamMode',
    label: 'Team Mode',
    values: ['co-op', 'teams', 'free-for-all'],
    missPenalty: 2,
    prompt: 'Another way?',
    labels: { 'co-op': 'Work together', teams: 'In teams', 'free-for-all': 'Free-for-all' }
  }
  //meanness: { kind: 'scale', label: 'Meanness', values: ['gentle', 'mild', 'pointed', 'mean', 'brutal'] },
  //deckBuilding: { kind: 'flag', label: 'Deck building' }
} as const;

// An answer offered for a trait.
// fits counts games that fit the session.
// left counts the unvoted ones.
export type TraitDirection<V extends string = string> = {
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
  [K in TraitName]: { trait: K; value: ValueOf<K>; options: TraitDirection<AnswerOf<K>>[] };
}[TraitName];

// One answer a person can give about a trait. matches says whether a game lies in that answer.
export type TraitOption = {
  value: string;
  matches: (game: GameSummary) => boolean;
};

export type TeamMode = AnswerOf<'teamMode'>;

// The answers that can be given about a trait of this game, read from its TRAITS entry.
export function traitOptions(trait: TraitName, game: GameSummary): TraitOption[] {
  const config = TRAITS[trait];
  switch (config.kind) {
    case 'playtime': {
      const own = playtimeBucket(game);
      return [
        { value: 'shorter', matches: (other) => playtimeBucket(other) < own },
        { value: 'longer', matches: (other) => playtimeBucket(other) > own }
      ];
    }
    case 'choice': {
      const { field } = config;
      return config.values
        .filter((value) => value !== game[field])
        .map((value) => ({ value, matches: (other) => other[field] === value }));
    }
  }
}

function fitStatus({ fits, left }: { fits: number; left: number }) {
  if (fits === 0) return { subLabel: 'no games fit', disabled: true };
  if (left === 0) return { subLabel: 'all rated', disabled: false };
}

export type TraitLabels = {
  value: string;
  prompt: string;
  options: { value: string; label: string; subLabel?: string; disabled?: boolean }[];
};

export function traitLabels(trait: TraitPrompt): TraitLabels {
  const config = TRAITS[trait.trait];
  const labels: Record<string, string> = config.labels;
  return {
    value: trait.trait === 'playtime' ? timeLabel(Math.round(trait.value)) : labels[trait.value],
    prompt: config.prompt,
    options: trait.options.map((o) => ({
      value: o.value,
      label: labels[o.value],
      ...fitStatus(o)
    }))
  };
}

// export const promptFor(game: GameSummary, trait: keyof TRAITS) {
//   return {
//    trait: trait,
//    value: game[trait],
//    options: availableOptions<>('teamMode', game, pool, input.personId)
//   }
// }
