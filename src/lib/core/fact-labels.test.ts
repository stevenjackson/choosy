import { describe, expect, it } from 'vitest';
import { factLabels } from './fact-labels';

describe('factLabels', () => {
  it('labels a playtime trait with its time, prompt and both directions', () => {
    const options = [
      { value: 'shorter' as const, direction: -1 as const, fits: 1, left: 1 },
      { value: 'longer' as const, direction: 1 as const, fits: 2, left: 1 }
    ];
    expect(factLabels({ trait: 'playtime', value: 40, options })).toEqual({
      value: '40 min',
      prompt: 'Shorter, longer?',
      options: [
        { value: 'shorter', label: 'Shorter' },
        { value: 'longer', label: 'Longer' }
      ]
    });
  });

  it('leaves out playtime options the trait does not list', () => {
    const options = [{ value: 'longer' as const, direction: 1 as const, fits: 1, left: 1 }];
    expect(factLabels({ trait: 'playtime', value: 40, options }).options).toEqual([
      { value: 'longer', label: 'Longer' }
    ]);
  });
});
