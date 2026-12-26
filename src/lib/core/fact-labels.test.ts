import { describe, expect, it } from 'vitest';
import { factLabels } from './fact-labels';

describe('factLabels', () => {
  it('labels a playtime fact with its time, prompt and both directions', () => {
    expect(factLabels({ fact: 'playtime', value: 40, options: ['shorter', 'longer'] })).toEqual({
      value: '40 min',
      prompt: 'Shorter, longer?',
      options: [
        { value: 'shorter', label: 'Shorter' },
        { value: 'longer', label: 'Longer' }
      ]
    });
  });

  it('leaves out playtime options the fact does not list', () => {
    expect(factLabels({ fact: 'playtime', value: 40, options: ['longer'] }).options).toEqual([
      { value: 'longer', label: 'Longer' }
    ]);
  });
});
