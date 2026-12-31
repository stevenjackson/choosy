import { describe, expect, it } from 'vitest';
import { countFitting, estimatedMinutes, fitsSetup, parseSetup, timeLabel } from './setup';
import type { GameSummary } from './game';

const game = (overrides: Partial<GameSummary>): GameSummary => ({
  id: 1,
  name: 'Game',
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 30,
  maxMinutes: 60,
  ...overrides
});

describe('parseSetup', () => {
  it('reads valid players and time', () => {
    expect(parseSetup({ players: '6', time: '120' })).toEqual({
      players: 6,
      minutes: 120,
      filters: []
    });
    expect(parseSetup({ players: '1', time: '240' })).toMatchObject({ players: 1, minutes: 240 });
  });

  it('falls back to the default for missing or invalid values', () => {
    expect(parseSetup({})).toEqual({ players: 4, minutes: 60, filters: [] });
    expect(parseSetup({ players: '0', time: '61' })).toMatchObject({ players: 4, minutes: 60 });
    expect(parseSetup({ players: '9', time: 'soon' })).toMatchObject({ players: 4, minutes: 60 });
    expect(parseSetup({ players: '3.5' })).toMatchObject({ players: 4, minutes: 60 });
  });

  it('reads a comma list of known filters and drops unknown names', () => {
    expect(parseSetup({ filters: 'party,noDice' }).filters).toEqual(['party', 'noDice']);
    expect(parseSetup({ filters: 'noDice,bogus,party,party' }).filters).toEqual([
      'party',
      'noDice'
    ]);
    expect(parseSetup({ filters: 'bogus' }).filters).toEqual([]);
  });
});

describe('filters', () => {
  const setup = { players: 4, minutes: 60, filters: ['noDice' as const] };

  it('drops a game tagged the wrong way for a filter that is on', () => {
    expect(fitsSetup(game({ tags: { dice: 'yes' } }), setup)).toBe(false);
    expect(fitsSetup(game({ tags: { dice: 'no' } }), setup)).toBe(true);
  });

  it('keeps a game with no tag yet, and ignores filters that are off', () => {
    expect(fitsSetup(game({}), setup)).toBe(true);
    expect(fitsSetup(game({ tags: { dice: 'yes' } }), { ...setup, filters: [] })).toBe(true);
  });
});

describe('estimatedMinutes', () => {
  it('is halfway between the published min and max', () => {
    expect(estimatedMinutes(game({ minMinutes: 30, maxMinutes: 90 }))).toBe(60);
    expect(estimatedMinutes(game({ minMinutes: 45, maxMinutes: 45 }))).toBe(45);
  });
});

describe('fitsSetup', () => {
  it('needs the player count inside the game range', () => {
    expect(fitsSetup(game({}), { players: 4, minutes: 60 })).toBe(true);
    expect(fitsSetup(game({}), { players: 5, minutes: 60 })).toBe(false);
    expect(fitsSetup(game({}), { players: 1, minutes: 60 })).toBe(false);
  });

  it('needs the estimated time to fit the time we have', () => {
    const long = game({ minMinutes: 60, maxMinutes: 120 }); // estimate 90
    expect(fitsSetup(long, { players: 2, minutes: 60 })).toBe(false);
    expect(fitsSetup(long, { players: 2, minutes: 90 })).toBe(true);
  });

  it('has no time limit at 4+ hours', () => {
    const epic = game({ minPlayers: 2, maxPlayers: 6, minMinutes: 300, maxMinutes: 360 });
    expect(fitsSetup(epic, { players: 2, minutes: 240 })).toBe(true);
    expect(fitsSetup(epic, { players: 2, minutes: 180 })).toBe(false);
  });
});

describe('countFitting', () => {
  it('counts only the games that fit', () => {
    const games = [
      game({ id: 1 }),
      game({ id: 2, maxPlayers: 2 }),
      game({ id: 3, maxMinutes: 180 })
    ];
    expect(countFitting(games, { players: 3, minutes: 60 })).toBe(1);
  });
});

describe('timeLabel', () => {
  it('reads times the way people say them', () => {
    expect(timeLabel(45)).toBe('45 min');
    expect(timeLabel(60)).toBe('1 hour');
    expect(timeLabel(90)).toBe('1.5 hours');
    expect(timeLabel(120)).toBe('2 hours');
    expect(timeLabel(240)).toBe('4+ hours');
  });
});
