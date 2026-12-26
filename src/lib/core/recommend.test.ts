import { describe, expect, it } from 'vitest';
import {
  factsFor,
  makeRecommendation,
  recommendationPool,
  type RecommendationInput,
  type Vote
} from './recommend';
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
  fact: null,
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
const poolIds = (value: RecommendationInput) => recommendationPool(value).map((g) => g.id);

describe('recommendationPool', () => {
  it('is empty when there are no games', () => {
    expect(poolIds(input([]))).toEqual([]);
  });

  it('only holds games that fit the session', () => {
    const tooManyPlayers = game(1, { minPlayers: 4, maxPlayers: 6 });
    const tooLong = game(2, { minMinutes: 90, maxMinutes: 120 });
    const fits = game(3);
    expect(poolIds(input([tooManyPlayers, tooLong, fits]))).toEqual([3]);
  });

  it('leaves out games the person has already voted on', () => {
    const games = [game(1), game(2), game(3)];
    expect(poolIds({ ...input(games), votes: [vote(3)] })).toEqual([1, 2]);
  });

  it('ignores votes that belong to someone else', () => {
    const games = [game(1), game(2), game(3)];
    expect(poolIds({ ...input(games), votes: [vote(2, { person: 'p2' })] })).toEqual([1, 2, 3]);
  });

  it('only holds shorter games once the person has said shorter', () => {
    const games = [
      game(1, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game they said shorter on
      game(3, { minMinutes: 90, maxMinutes: 120 }), // estimate 105, bucket 120: longer, so dropped
      game(4, { minMinutes: 10, maxMinutes: 30 }), // estimate 20, bucket 20: shorter, kept
      game(5, { minMinutes: 50, maxMinutes: 70 }) // estimate 60, bucket 60: same bucket, so dropped
    ];
    const said = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [vote(2, { fact: 'playtime', value: 'shorter' })]
    };
    expect(poolIds(said)).toEqual([1, 4]);
  });

  it('only holds games in the same bucket once the person has said just right', () => {
    const games = [
      game(1, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: different, so dropped
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game they said just right on
      game(3, { minMinutes: 90, maxMinutes: 120 }), // estimate 105, bucket 120: different, so dropped
      game(4, { minMinutes: 10, maxMinutes: 30 }), // estimate 20, bucket 20: different, so dropped
      game(5, { minMinutes: 50, maxMinutes: 70 }) // estimate 60, bucket 60: same bucket, kept
    ];
    const said = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [vote(2, { fact: 'playtime', value: 'just-right' })]
    };
    expect(poolIds(said)).toEqual([5]);
  });

  it('only holds longer games once the person has said longer', () => {
    const games = [
      game(1, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: the game they said longer on
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: longer, kept
      game(3, { minMinutes: 90, maxMinutes: 120 }), // estimate 105, bucket 120: longer, kept
      game(4, { minMinutes: 10, maxMinutes: 30 }) // estimate 20, bucket 20: shorter, dropped
    ];
    const said = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [vote(1, { fact: 'playtime', value: 'longer' })]
    };
    expect(poolIds(said)).toEqual([2, 3]);
  });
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

  it('builds the facts for a game from the pool it could be swapped with', () => {
    const shown = game(1, { minMinutes: 30, maxMinutes: 50 });
    const pool = [shown, game(2, { minMinutes: 50, maxMinutes: 70 })];
    expect(factsFor(shown, pool)).toEqual([{ fact: 'playtime', value: 40, options: ['longer'] }]);
  });
});
