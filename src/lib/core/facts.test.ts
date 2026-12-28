import { describe, expect, it } from 'vitest';
import { estimatedMinutes, TIME_OPTIONS } from './setup';
import { scaleBucket } from './traits/scale';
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

describe('playtime bucket', () => {
  it('puts a game in the smallest time option that covers its estimate', () => {
    // Estimate is 40 minutes; 45 is the smallest setup option that covers it.
    expect(
      scaleBucket(estimatedMinutes(game({ minMinutes: 30, maxMinutes: 50 })), TIME_OPTIONS)
    ).toBe(45);
  });
});
