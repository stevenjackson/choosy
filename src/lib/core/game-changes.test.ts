import { describe, expect, it } from 'vitest';
import { changedTraits } from './game-changes';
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

describe('changedTraits', () => {
  it('is empty when nothing changed', () => {
    const original = game({});
    expect(changedTraits(original, game({}))).toEqual([]);
  });

  it('lists only the fields that changed, as trait values', () => {
    const original = game({});
    const updated = game({ maxPlayers: 6, maxMinutes: 90 });
    expect(changedTraits(original, updated)).toEqual([
      { trait: 'maxPlayers', value: '6' },
      { trait: 'maxMinutes', value: '90' }
    ]);
  });

  it('reports a changed name', () => {
    expect(changedTraits(game({}), game({ name: 'Root' }))).toEqual([
      { trait: 'name', value: 'Root' }
    ]);
  });

  it('reports a team mode set for the first time', () => {
    expect(changedTraits(game({}), game({ teamMode: 'co-op' }))).toEqual([
      { trait: 'teamMode', value: 'co-op' }
    ]);
  });

  it("ignores a team mode that isn't set", () => {
    expect(changedTraits(game({ teamMode: 'co-op' }), game({ teamMode: undefined }))).toEqual([]);
  });

  it('reports every trait in a fixed order when all changed', () => {
    const updated = game({
      name: 'Root',
      minPlayers: 1,
      maxPlayers: 4,
      minMinutes: 45,
      maxMinutes: 120
    });
    expect(changedTraits(game({}), updated).map((change) => change.trait)).toEqual([
      'name',
      'minPlayers',
      'minMinutes',
      'maxMinutes'
    ]);
  });

  it('ignores the id, since it never comes from the form', () => {
    expect(changedTraits(game({ id: 1 }), game({ id: 2 }))).toEqual([]);
  });
});
