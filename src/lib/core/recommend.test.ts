import { describe, expect, it } from 'vitest';
import { factsFor, makeRecommendation, type RecommendationInput, type Vote } from './recommend';
import type { GameSummary } from './game';

const personId = 'p1';
const game = (id: number, overrides: Partial<GameSummary> = {}): GameSummary => ({
  id,
  name: `Game ${id}`,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 30,
  maxMinutes: 60,
  ...overrides
});
const vote = (game: number, overrides: Partial<Vote> = {}): Vote => ({
  id: `v${game}`,
  person: 'p1',
  game,
  value: 'yes',
  ...overrides
});
const input = (
  games: GameSummary[],
  session = { players: 3, minutes: 60 }
): RecommendationInput => ({
  personId,
  session,
  games,
  votes: []
});

describe('makeRecommendation', () => {
  it('returns null when there are no games', () => {
    expect(makeRecommendation(input([]))).toBeNull();
  });

  it('picks the game the random number lands on', () => {
    const games = [game(1), game(2), game(3)];
    expect(makeRecommendation(input(games), () => 0)?.game.id).toBe(1);
    expect(makeRecommendation(input(games), () => 0.5)?.game.id).toBe(2);
    expect(makeRecommendation(input(games), () => 0.999)?.game.id).toBe(3);
  });

  it('only suggests games that fit the session', () => {
    const tooManyPlayers = game(1, { minPlayers: 4, maxPlayers: 6 });
    const tooLong = game(2, { minMinutes: 90, maxMinutes: 120 });
    const fits = game(3);
    const pick = makeRecommendation(input([tooManyPlayers, tooLong, fits]), () => 0.999);
    expect(pick?.game.id).toBe(3);
  });

  it('never suggests a game the person has already voted on', () => {
    const games = [game(1), game(2), game(3)];
    const votedOn = { ...input(games), votes: [vote(3)] };
    expect(makeRecommendation(votedOn, () => 0.999)?.game.id).not.toBe(3);
  });

  it('ignores votes that belong to someone else', () => {
    const games = [game(1), game(2), game(3)];
    const votes = [vote(2, { person: 'p2' })];
    expect(makeRecommendation({ ...input(games), votes }, () => 0.999)?.game.id).toBe(3);
  });

  it('includes a playtime fact at the estimated minutes, offering only real neighbours', () => {
    const games = [game(1, { minMinutes: 30, maxMinutes: 50 }), game(2, { minMinutes: 50, maxMinutes: 70 })];
    const pick = makeRecommendation(input(games), () => 0);
    expect(pick?.facts).toEqual([{ fact: 'playtime', value: 40, options: ['longer'] }]);
  });

  it('keeps the playtime fact with no options when no remaining game is in another bucket', () => {
    const games = [game(1, { minMinutes: 30, maxMinutes: 50 }), game(2, { minMinutes: 35, maxMinutes: 45 })];
    expect(makeRecommendation(input(games), () => 0)?.facts).toEqual([
      { fact: 'playtime', value: 40, options: [] }
    ]);
  });

  it('only counts games still left to pick when offering options', () => {
    const games = [game(1, { minMinutes: 30, maxMinutes: 50 }), game(2, { minMinutes: 50, maxMinutes: 70 })];
    const votedOn = { ...input(games), votes: [vote(2)] };
    expect(makeRecommendation(votedOn, () => 0)?.facts).toEqual([
      { fact: 'playtime', value: 40, options: [] }
    ]);
  });

  it('returns null when no game fits the session', () => {
    const tooLong = game(1, { minMinutes: 90, maxMinutes: 120 });
    expect(makeRecommendation(input([tooLong]))).toBeNull();
  });

  it('builds the facts for a game from the pool it could be swapped with', () => {
    const shown = game(1, { minMinutes: 30, maxMinutes: 50 });
    const pool = [shown, game(2, { minMinutes: 50, maxMinutes: 70 })];
    expect(factsFor(shown, pool)).toEqual([{ fact: 'playtime', value: 40, options: ['longer'] }]);
  });
});
