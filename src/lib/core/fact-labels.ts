import type { FactPrompt, Format } from './facts';
import { timeLabel } from './setup';

export type FactLabels = {
  value: string;
  prompt: string;
  options: { value: string; label: string; subLabel?: string; disabled?: boolean }[];
};

//TODO - revisit with something like "under 1 hour", "over 1 hour"
const PLAYTIME_LABELS: Record<'shorter' | 'longer', string> = {
  shorter: 'Shorter',
  longer: 'Longer'
};

const FORMAT_LABELS: Record<Format, string> = {
  'co-op': 'Work together',
  teams: 'In teams',
  'free-for-all': 'Free-for-all'
};

export function factLabels(fact: FactPrompt): FactLabels {
  return labelsFor(fact);
}

function labelsFor(fact: FactPrompt): FactLabels {
  switch (fact.fact) {
    case 'playtime':
      return {
        value: timeLabel(Math.round(fact.value)),
        prompt: 'Shorter, longer?',
        options: fact.options.map((o) => ({
          value: o.value,
          label: PLAYTIME_LABELS[o.value],
          ...directionStatus(o)
        }))
      };
    case 'format':
      return {
        value: FORMAT_LABELS[fact.value],
        prompt: 'Another way?',
        options: fact.options.map((o) => ({ value: o.value, label: FORMAT_LABELS[o.value] }))
      };
  }
}

function directionStatus({ fits, left }: { fits: number; left: number }) {
  if (fits === 0) return { subLabel: 'no games fit', disabled: true };
  if (left === 0) return { subLabel: 'all rated', disabled: false };
}
