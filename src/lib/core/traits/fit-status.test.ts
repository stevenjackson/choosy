import { describe, expect, it } from 'vitest';
import { fitStatus } from './fit-status';

describe('fitStatus', () => {
  it('disables an answer no game fits', () => {
    expect(fitStatus({ fits: 0, left: 2 })).toEqual({ subLabel: 'no games fit', disabled: true });
  });

  it('marks an answer whose games are all rated', () => {
    expect(fitStatus({ fits: 2, left: 0 })).toEqual({ subLabel: 'all rated' });
  });

  it('adds nothing otherwise', () => {
    expect(fitStatus({ fits: 2, left: 1 })).toEqual({});
  });
});
