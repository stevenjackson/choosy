import { describe, expect, it } from 'vitest';
import { makeRecommendation, type RecommendationInput } from './recommend';
import type { GameSummary } from './game';

const person = { id: 'p1', name: 'Mo' };
const game = (id: number, overrides: Partial<GameSummary> = {}): GameSummary => ({
  id,
  name: `Game ${id}`,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 30,
  maxMinutes: 60,
  ...overrides
});
const input = (
  games: GameSummary[],
  session = { players: 3, minutes: 60 }
): RecommendationInput => ({
  person,
  session,
  games
});

describe('makeRecommendation', () => {
  it('returns null when there are no games', () => {
    expect(makeRecommendation(input([]))).toBeNull();
  });

  it('picks the game the random number lands on', () => {
    const games = [game(1), game(2), game(3)];
    expect(makeRecommendation(input(games), () => 0)?.id).toBe(1);
    expect(makeRecommendation(input(games), () => 0.5)?.id).toBe(2);
    expect(makeRecommendation(input(games), () => 0.999)?.id).toBe(3);
  });

  it('only suggests games that fit the session', () => {
    const tooManyPlayers = game(1, { minPlayers: 4, maxPlayers: 6 });
    const tooLong = game(2, { minMinutes: 90, maxMinutes: 120 });
    const fits = game(3);
    const pick = makeRecommendation(input([tooManyPlayers, tooLong, fits]), () => 0.999);
    expect(pick?.id).toBe(3);
  });

  it('returns null when no game fits the session', () => {
    const tooLong = game(1, { minMinutes: 90, maxMinutes: 120 });
    expect(makeRecommendation(input([tooLong]))).toBeNull();
  });
});
