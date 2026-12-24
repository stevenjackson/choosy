import { describe, expect, it } from 'vitest';
import { pickShelf } from './shelf';
import type { GameSummary } from './game';

const game = (
  id: number,
  minPlayers: number,
  minMinutes: number,
  maxPlayers = minPlayers
): GameSummary => ({
  id,
  name: `Game ${id}`,
  minPlayers,
  maxPlayers,
  minMinutes,
  maxMinutes: minMinutes
});

describe('pickShelf', () => {
  it('returns every game when there are fewer than the shelf size', () => {
    const games = [game(2, 2, 30), game(1, 1, 15)];
    expect(pickShelf(games).map((g) => g.id)).toEqual([1, 2]);
  });

  it('leaves out games whose names are too long for a spine', () => {
    const longName = { ...game(1, 2, 15), name: 'x'.repeat(21) };
    const okName = { ...game(2, 2, 15), name: 'x'.repeat(20) };
    expect(pickShelf([longName, okName]).map((g) => g.id)).toEqual([2]);
  });

  it('is the same regardless of input order', () => {
    const games = Array.from({ length: 40 }, (_, i) => game(i + 1, (i % 4) + 1, 15 + (i % 8) * 15));
    const reversed = [...games].reverse();
    expect(pickShelf(reversed)).toEqual(pickShelf(games));
  });

  it('returns 16 distinct games in id order', () => {
    const games = Array.from({ length: 40 }, (_, i) => game(i + 1, (i % 4) + 1, 15 + (i % 8) * 15));
    const shelf = pickShelf(games);
    const ids = shelf.map((g) => g.id);
    expect(shelf).toHaveLength(16);
    expect(new Set(ids).size).toBe(16);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
  });

  it('includes games for the minimum player counts and times it covers', () => {
    const games = [
      ...Array.from({ length: 10 }, (_, i) => game(100 + i, 2, 15)),
      game(200, 3, 30),
      game(201, 3, 30),
      game(202, 3, 30),
      game(203, 3, 30),
      game(300, 4, 60),
      game(301, 4, 90),
      game(302, 4, 120),
      ...Array.from({ length: 10 }, (_, i) => game(400 + i, 4, 60))
    ];
    const shelf = pickShelf(games);
    expect(shelf.some((g) => g.minPlayers === 3)).toBe(true);
    expect(shelf.some((g) => g.minMinutes === 90)).toBe(true);
    expect(shelf.some((g) => g.minMinutes === 120)).toBe(true);
    expect(shelf.some((g) => g.minMinutes === 15)).toBe(true);
    expect(shelf.some((g) => g.minPlayers === 2)).toBe(true);
  });
});
