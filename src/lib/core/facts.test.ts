import { describe, expect, it } from 'vitest';
import { availableOptions, playtimeBucket } from './facts';
import type { GameSummary } from './game';

const game = (overrides: Partial<GameSummary>): GameSummary => ({
  id: 1,
  name: 'Game 1',
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 30,
  maxMinutes: 50,
  ...overrides
});

describe('playtimeBucket', () => {
  it('puts a game in the smallest time option that covers its estimate', () => {
    // Estimate is 40 minutes; 45 is the smallest setup option that covers it.
    expect(playtimeBucket(game({ minMinutes: 30, maxMinutes: 50 }))).toBe(45);
  });
});

describe('availableOptions', () => {
  it('offers a direction only when a remaining game sits in a bucket that way', () => {
    const picked = game({ id: 1, minMinutes: 30, maxMinutes: 50 }); // bucket 45
    const sameBucket = game({ id: 2, minMinutes: 35, maxMinutes: 45 }); // bucket 45
    const longer = game({ id: 3, minMinutes: 50, maxMinutes: 70 }); // bucket 60
    const shorter = game({ id: 4, minMinutes: 10, maxMinutes: 30 }); // bucket 20

    expect(availableOptions('playtime', picked, [sameBucket, longer])).toEqual(['longer']);
    expect(availableOptions('playtime', picked, [sameBucket, shorter])).toEqual(['shorter']);
    expect(availableOptions('playtime', picked, [sameBucket])).toEqual([]);
  });
});
