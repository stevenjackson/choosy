import type { GameSummary, Vote } from './game';
import { calculateChoiceMiss, choiceOptions, choiceValueLabel } from './traits/choice';
import {
  calculatePlaytimeMiss,
  estimatedMinutes,
  playtimeOptions,
  playtimeValueLabel
} from './traits/playtime';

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

export type TraitValue = {
  [K in TraitName]: { trait: K; value: ValueOf<K> };
}[TraitName];

export type TraitPrompt = {
  [K in TraitName]: { trait: K; value: ValueOf<K>; options: TraitOptionFit[] };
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

// The traits this game has a value for, with that value.
export function gameTraits(game: GameSummary): TraitValue[] {
  const found: TraitValue[] = [];
  for (const trait of Object.keys(TRAITS) as TraitName[]) {
    if (trait === 'playtime') {
      found.push({ trait: 'playtime', value: estimatedMinutes(game) });
    } else {
      const value = game[trait];
      if (value === undefined) continue;
      found.push({ trait, value });
    }
  }
  return found;
}

// Alternate options for this trait (those that don't match the game)
export function alternateOptions(traitName: TraitName, game: GameSummary): TraitMatcher[] {
  const trait = TRAITS[traitName];
  switch (trait.kind) {
    case 'playtime':
      return playtimeOptions(game);
    case 'choice':
      if (traitName == 'playtime') throw new Error('inconceivable');
      return choiceOptions(traitName, trait, game);
  }
}

// How far a game misses one of a person's answers. 0 for a yes/no vote on the game, or when it does what the answer asked.
export function traitMiss(candidate: GameSummary, vote: Vote, games: GameSummary[]): number {
  if (vote.trait === null) return 0;

  const traitName = vote.trait;
  const trait = TRAITS[traitName];
  switch (trait.kind) {
    case 'playtime':
      return calculatePlaytimeMiss(candidate, vote, games);
    case 'choice':
      if (traitName == 'playtime') throw new Error('inconceivable');
      return calculateChoiceMiss(candidate, vote, traitName, TRAITS[traitName].missPenalty);
  }
}
