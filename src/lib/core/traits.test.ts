import { describe, expect, it } from 'vitest';
import { traitLabels } from './traits';

describe('traitLabels', () => {
  it('labels a playtime trait with its time, prompt and both answers', () => {
    const options = [
      { value: 'shorter' as const, fits: 1, left: 1 },
      { value: 'longer' as const, fits: 2, left: 1 }
    ];
    expect(traitLabels({ trait: 'playtime', value: 40, options })).toEqual({
      value: '40 min',
      prompt: 'Shorter, longer?',
      options: [
        { value: 'shorter', label: 'Shorter', fits: 1, left: 1 },
        { value: 'longer', label: 'Longer', fits: 2, left: 1 }
      ]
    });
  });

  it('labels a choice trait with its answer', () => {
    const options = [{ value: 'teams' as const, fits: 3, left: 0 }];
    expect(traitLabels({ trait: 'teamMode', value: 'co-op', options })).toEqual({
      value: 'Work together',
      prompt: 'Another way?',
      options: [{ value: 'teams', label: 'In teams', fits: 3, left: 0 }]
    });
  });
});
