import { describe, expect, it } from 'vitest';
import { alternateOptions, gameTraits, traitLabels, traitMiss } from './traits';
import { estimatedMinutes, TIME_OPTIONS } from './setup';
import { scaleBucket } from './traits/scale';
import type { GameSummary } from './game';
import type { Vote } from './votes';

const game = (id: number, overrides: Partial<GameSummary> = {}): GameSummary => ({
  id,
  name: `Game ${id}`,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 30,
  maxMinutes: 60,
  ...overrides
});

const complexityVote = (said: number, value: 'simpler' | 'heavier'): Vote => ({
  id: `v${said}`,
  person: 'p1',
  game: said,
  trait: 'complexity',
  value,
  time: new Date('2026-12-26T10:00:00Z')
});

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

  it('labels a complexity trait with its step word, prompt and both answers', () => {
    const options = [{ value: 'simpler' as const, fits: 1, left: 0 }];
    expect(traitLabels({ trait: 'complexity', value: 2.3, options })).toEqual({
      value: 'Medium',
      prompt: 'Simpler, heavier?',
      options: [{ value: 'simpler', label: 'Simpler', fits: 1, left: 0 }]
    });
  });
});

describe('complexity trait', () => {
  it('has a value for a game only when the game has one', () => {
    expect(gameTraits(game(1, { complexity: 2.3 }))).toContainEqual({
      trait: 'complexity',
      value: 2.3
    });
    expect(gameTraits(game(2)).some((trait) => trait.trait === 'complexity')).toBe(false);
  });

  it('offers Simpler and Heavier as answers to a game in the middle', () => {
    const subject = game(1, { complexity: 2.3 });
    const [simpler, heavier] = alternateOptions('complexity', subject);
    const simple = game(2, { complexity: 1.5 });
    const middle = game(3, { complexity: 2.8 });
    const complex = game(4, { complexity: 4.2 });
    const unvalued = game(5);

    expect(simpler.matches(simple)).toBe(true);
    expect(simpler.matches(middle)).toBe(false);
    expect(simpler.matches(unvalued)).toBe(false);
    expect(heavier.matches(complex)).toBe(true);
    expect(heavier.matches(middle)).toBe(false);
    expect(heavier.matches(unvalued)).toBe(false);
  });

  it('misses a Simpler answer by the steps a game is above it', () => {
    const said = game(1, { complexity: 2.3 });
    const games = [said, game(2, { complexity: 3.8 })];
    const answer = complexityVote(1, 'simpler');

    // 3.8 is bucket 4, two steps above the said game's bucket 3.
    expect(traitMiss(game(2, { complexity: 3.8 }), answer, games)).toBe(2);
    // 1.5 is bucket 2, one step below, so it does what Simpler asked.
    expect(traitMiss(game(3, { complexity: 1.5 }), answer, games)).toBe(0);
  });

  it('scores a game with no complexity value as Medium (3)', () => {
    const games = [game(1, { complexity: 2.3 }), game(2)];
    // game 1 buckets to Medium, so "heavier" is one step past an unset game scored as Medium
    expect(traitMiss(game(2), complexityVote(1, 'heavier'), games)).toBe(1);
  });
});

describe('playtime trait', () => {
  it('puts a game in the smallest time option that covers its estimate', () => {
    // Estimate is 40 minutes; 45 is the smallest setup option that covers it.
    expect(
      scaleBucket(estimatedMinutes(game(1, { minMinutes: 30, maxMinutes: 50 })), TIME_OPTIONS)
    ).toBe(45);
  });
});
