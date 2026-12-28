import { describe, expect, it } from 'vitest';
import { beliefsFor } from './beliefs';
import type { GameSummary } from './game';
import type { Vote } from './votes';
import type { TraitName } from './traits';

const game = (id: number, overrides: Partial<GameSummary> = {}): GameSummary => ({
  id,
  name: `Game ${id}`,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 60,
  maxMinutes: 60,
  complexity: 2.8,
  teamMode: 'co-op',
  ...overrides
});
const season1 = game(1);
const risk = game(2, {
  minMinutes: 120,
  maxMinutes: 120,
  complexity: 2.1,
  teamMode: 'free-for-all'
});

const vote = (shown: GameSummary, value = 'yes', trait: TraitName | null = null): Vote => ({
  id: `${shown.id}-${value}`,
  person: 'p1',
  game: shown.id,
  trait,
  value,
  time: new Date('2026-12-26T10:00:00Z')
});

const belief = (trait: TraitName, votes: Vote[], games = [season1, risk], minutes = 240) => {
  const found = beliefsFor({ personId: 'p1', session: { players: 4, minutes }, games, votes }).find(
    (b) => b.trait === trait
  );
  if (!found) throw new Error(`No belief for ${trait}`);
  return found;
};
const timesEven = (...args: Parameters<typeof belief>) =>
  Object.fromEntries(belief(...args).options.map((o) => [o.label, o.timesEven]));

describe('beliefsFor', () => {
  it('starts every trait even, whatever is on the shelf', () => {
    const { options, best } = belief('teamMode', [], [season1, game(3), game(4), risk]);
    expect(options.map((o) => o.label)).toEqual(['Work together', 'In teams', 'Free-for-all']);
    for (const option of options) {
      expect(option.share).toBeCloseTo(1 / 3, 6);
      expect(option.timesEven).toBeCloseTo(1, 6);
    }
    expect(best).toEqual([]);
  });

  it('leans toward the facts of a game that got a Yes', () => {
    const votes = [vote(season1)];
    expect(belief('playtime', votes).best[0].label).toBe('1 hour');
    expect(belief('complexity', votes).best[0].label).toBe('Medium');
    expect(belief('teamMode', votes).best[0].label).toBe('Work together');
  });

  it('gives the same answer whatever else is on the shelf', () => {
    const more = [season1, risk, game(3, { minMinutes: 15, maxMinutes: 15 }), game(4)];
    expect(belief('playtime', [vote(season1)], more)).toEqual(belief('playtime', [vote(season1)]));
  });

  it('moves only the trait an answer is about', () => {
    const votes = [vote(risk, 'co-op', 'teamMode')];
    // A different team mode misses by 2, so it keeps a quarter: 1 to 1/4 to 1/4.
    expect(belief('teamMode', votes).best[0].share).toBeCloseTo(2 / 3, 6);
    expect(belief('playtime', votes).best).toEqual([]);
    expect(belief('complexity', votes).best).toEqual([]);
  });

  it('treats every shorter length the same after Shorter', () => {
    const votes = [vote(risk, 'shorter', 'playtime')];
    expect(belief('playtime', votes).best.map((o) => o.label)).toEqual([
      '15 min',
      '20 min',
      '30 min',
      '45 min',
      '1 hour',
      '1.5 hours'
    ]);
    const shares = timesEven('playtime', votes);
    expect(shares['15 min']).toBeCloseTo(shares['1.5 hours'], 6);
    expect(shares['2 hours']).toBeCloseTo(shares['1.5 hours'] / 2, 6);
  });

  it('learns less from a Nope than from a Yes', () => {
    const afterYes = timesEven('teamMode', [vote(season1)])['Work together'];
    const afterNope = timesEven('teamMode', [vote(season1, 'no')])['Work together'];
    expect(afterNope).toBeLessThan(1);
    expect(1 - afterNope).toBeLessThan(afterYes - 1);
  });

  it('only offers lengths that fit the session', () => {
    expect(belief('playtime', [], undefined, 30).options.map((o) => o.label)).toEqual([
      '15 min',
      '20 min',
      '30 min'
    ]);
  });

  it('ignores votes that belong to someone else', () => {
    expect(belief('teamMode', [{ ...vote(season1), person: 'p2' }])).toEqual(
      belief('teamMode', [])
    );
  });
});
