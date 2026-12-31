import type { GameSummary, GameVote } from './game';
import type { Vote } from './votes';
import { calculateChoiceMiss, choiceOptions, choiceValueLabel } from './traits/choice';
import { estimatedMinutes, timeLabel, TIME_OPTIONS } from './setup';
import { calculateScaleMiss, scaleBucket, scaleOptions } from './traits/scale';

export const TRAITS = {
  playtime: {
    kind: 'scale',
    values: ['shorter', 'longer'],
    steps: TIME_OPTIONS,
    answers: { lower: 'shorter', higher: 'longer' },
    valueOf: (game: GameSummary) => estimatedMinutes(game),
    valueLabel: (minutes: number) => timeLabel(Math.round(minutes)),
    prompt: 'Shorter, longer?',
    labels: { shorter: 'Shorter', longer: 'Longer' }
  },
  complexity: {
    kind: 'scale',
    values: ['simpler', 'heavier'],
    steps: [2, 3, 4, 5],
    answers: { lower: 'simpler', higher: 'heavier' },
    valueOf: (game: GameSummary) => game.complexity,
    scoringDefault: 3,
    prompt: 'Simpler, heavier?',
    labels: { simpler: 'Simpler', heavier: 'Heavier' },
    stepLabels: { 2: 'Light', 3: 'Medium', 4: 'Complex', 5: 'Heavy' } as Record<number, string>,
    valueLabel(value: number) {
      return this.stepLabels[scaleBucket(value, this.steps)];
    }
  },
  teamMode: {
    kind: 'choice',
    label: 'Team Mode',
    values: ['co-op', 'teams', 'free-for-all'],
    missPenalty: 2,
    // Scoring assumes this answer for a game with no value set. Display and editing still show it blank.
    scoringDefault: 'free-for-all',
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

// The traits whose kind is 'choice'.
export type ChoiceTraitName = {
  [K in TraitName]: (typeof TRAITS)[K] extends { kind: 'choice' } ? K : never;
}[TraitName];

// The answers a trait offers, from its TRAITS values.
type AnswerOf<K extends TraitName> = (typeof TRAITS)[K]['values'][number];

// A playtime or scale trait's value is a number; a choice trait's value is one of its answers.
type ValueOf<K extends TraitName> = (typeof TRAITS)[K] extends { kind: 'choice' }
  ? AnswerOf<K>
  : number;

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

// One answer a person can give about a trait. matches says whether a game lies in that answer.
type TraitMatcher = {
  value: string;
  matches: (game: GameSummary) => boolean;
};

export type TeamMode = AnswerOf<'teamMode'>;

function isChoiceTrait(name: TraitName): name is ChoiceTraitName {
  return TRAITS[name].kind === 'choice';
}

// The name and config of a choice trait. Only called once the switch has said the kind is 'choice'.
function choiceTrait(name: TraitName) {
  if (!isChoiceTrait(name)) throw new Error('inconceivable');
  return { ...TRAITS[name], name };
}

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

// The traits this game has a value for, with that value.
export function gameTraits(game: GameSummary): TraitValue[] {
  const found: TraitValue[] = [];
  for (const trait of Object.keys(TRAITS) as TraitName[]) {
    const config = TRAITS[trait];
    const value = config.kind === 'scale' ? config.valueOf(game) : game[trait as keyof GameSummary];
    if (value === undefined) continue;
    found.push({ trait, value } as TraitValue);
  }
  return found;
}

// How a game reads for its rules and team mode, with the scoring defaults filled in when a value is missing.
export function gameLabels(game: GameSummary): { rules: string; mode: string } {
  return {
    rules: TRAITS.complexity.valueLabel(game.complexity ?? TRAITS.complexity.scoringDefault),
    mode: TRAITS.teamMode.valueLabel(game.teamMode ?? TRAITS.teamMode.scoringDefault)
  };
}

// The game's time, rules and team mode on one line, e.g. '45 min, some rules, free-for-all'.
// Rules read as easy, some or deep by complexity, which is how the hunch prototype words them.
export function gameLine(game: GameSummary): string {
  const complexity = game.complexity ?? TRAITS.complexity.scoringDefault;
  const rules = complexity < 1.5 ? 'easy rules' : complexity < 2.2 ? 'some rules' : 'deep rules';
  const { mode } = gameLabels(game);
  return `${timeLabel(Math.round(estimatedMinutes(game)))}, ${rules}, ${mode.toLowerCase()}`;
}

// Alternate options for this trait (those that don't match the game)
export function alternateOptions(traitName: TraitName, game: GameSummary): TraitMatcher[] {
  const trait = TRAITS[traitName];
  switch (trait.kind) {
    case 'choice': {
      return choiceOptions(choiceTrait(traitName), game);
    }
    case 'scale':
      return scaleOptions(trait, game);
  }
}

// How far a game misses one of a person's answers. 0 for a yes/no vote on the game, or when it does what the answer asked.
export function traitMiss(candidate: GameSummary, vote: Vote, games: GameSummary[]): number {
  if (vote.trait === null) return 0;

  const gameVote: GameVote = { game: games.find((game) => game.id === vote.game), vote };
  const traitName = vote.trait;
  const trait = TRAITS[traitName];
  switch (trait.kind) {
    case 'choice': {
      return calculateChoiceMiss(choiceTrait(traitName), candidate, gameVote);
    }
    case 'scale':
      return calculateScaleMiss(trait, candidate, gameVote);
  }
}
