import type { TeamMode, TraitPrompt } from './traits';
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

const TEAM_MODE_LABELS: Record<TeamMode, string> = {
  'co-op': 'Work together',
  teams: 'In teams',
  'free-for-all': 'Free-for-all'
};

export function factLabels(trait: TraitPrompt): FactLabels {
  switch (trait.trait) {
    case 'playtime':
      return {
        value: timeLabel(Math.round(trait.value)),
        prompt: 'Shorter, longer?',
        options: trait.options.map((o) => ({
          value: o.value,
          label: PLAYTIME_LABELS[o.value],
          ...directionStatus(o)
        }))
      };
    case 'teamMode':
      return {
        value: TEAM_MODE_LABELS[trait.value],
        prompt: 'Another way?',
        options: trait.options.map((o) => ({ value: o.value, label: TEAM_MODE_LABELS[o.value] }))
      };
  }
}

function directionStatus({ fits, left }: { fits: number; left: number }) {
  if (fits === 0) return { subLabel: 'no games fit', disabled: true };
  if (left === 0) return { subLabel: 'all rated', disabled: false };
}
