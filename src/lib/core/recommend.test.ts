import { describe, expect, it } from 'vitest';
import { makeRecommendation } from './recommend';
import type { GameSummary } from '#lib/ports/games';

const person = { id: 'p1', name: 'Mo' };
const game = (id: number): GameSummary => ({
  id,
  name: `Game ${id}`,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 30,
  maxMinutes: 60
});

describe('makeRecommendation', () => {
  it('returns null when there are no games', () => {
    expect(makeRecommendation(person, [])).toBeNull();
  });

  it('picks the game the random number lands on', () => {
    const games = [game(1), game(2), game(3)];
    expect(makeRecommendation(person, games, () => 0)?.id).toBe(1);
    expect(makeRecommendation(person, games, () => 0.5)?.id).toBe(2);
    expect(makeRecommendation(person, games, () => 0.999)?.id).toBe(3);
  });
});
