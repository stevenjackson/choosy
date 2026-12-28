import { describe, expect, it } from 'vitest';
import { similarity } from './similarity';
import type { GameSummary } from './game';

// Games copied from data/games.json and data/traits.json, so the cases match the real library.
const pandemic: GameSummary = {
  id: 30549,
  name: 'Pandemic',
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 45,
  maxMinutes: 45,
  complexity: 2.4,
  teamMode: 'co-op'
};
const pandemicIberia: GameSummary = {
  id: 198928,
  name: 'Pandemic: Iberia',
  minPlayers: 2,
  maxPlayers: 5,
  minMinutes: 45,
  maxMinutes: 45,
  complexity: 2.6,
  teamMode: 'co-op'
};
const pandemicRapidResponse: GameSummary = {
  id: 280789,
  name: 'Pandemic: Rapid Response',
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 20,
  maxMinutes: 20,
  complexity: 1.8,
  teamMode: 'co-op'
};
const risk: GameSummary = {
  id: 181,
  name: 'Risk',
  minPlayers: 2,
  maxPlayers: 6,
  minMinutes: 120,
  maxMinutes: 120,
  complexity: 2.1,
  teamMode: 'free-for-all'
};
const forbiddenDesert: GameSummary = {
  id: 136063,
  name: 'Forbidden Desert',
  minPlayers: 2,
  maxPlayers: 5,
  minMinutes: 45,
  maxMinutes: 45,
  complexity: 2.0,
  teamMode: 'co-op'
};
const takenoko: GameSummary = {
  id: 70919,
  name: 'Takenoko',
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 45,
  maxMinutes: 45,
  complexity: 2.0,
  teamMode: 'free-for-all'
};
// Catan has no team mode or complexity in the test copy, so it scores as the defaults.
const catanUnset: GameSummary = {
  id: 13,
  name: 'Catan',
  minPlayers: 3,
  maxPlayers: 4,
  minMinutes: 60,
  maxMinutes: 120
};
const catanDefaults: GameSummary = {
  ...catanUnset,
  complexity: 3,
  teamMode: 'free-for-all'
};

describe('similarity', () => {
  it('is 1 for a game and itself', () => {
    expect(similarity(pandemic, pandemic)).toBe(1);
  });

  it('is the same both ways', () => {
    expect(similarity(pandemic, risk)).toBe(similarity(risk, pandemic));
  });

  it('counts a team mode difference alone as a miss of 2', () => {
    // Forbidden Desert and Takenoko share play time and complexity; only team mode differs.
    expect(similarity(forbiddenDesert, takenoko)).toBeCloseTo(Math.exp(-2 / 2), 6);
  });

  it('ranks a same-series game with similar weight above a long, heavier, different-team game', () => {
    // Pandemic vs Iberia: same time, complexity 0.2 apart. Pandemic vs Risk: 3 time steps, 0.3 complexity, team mode.
    expect(similarity(pandemic, pandemicIberia)).toBeGreaterThan(similarity(pandemic, risk));
  });

  it('scores time by the steps between play-time options', () => {
    // Pandemic (45 min) is 2 options from Rapid Response (20 min, rounds up to 20), complexity 0.6 apart.
    const distance = 2 * 0.7 + 0.6 * 1.2;
    expect(similarity(pandemic, pandemicRapidResponse)).toBeCloseTo(Math.exp(-distance / 2), 6);
  });

  it('scores an unset complexity and team mode as the defaults', () => {
    expect(similarity(catanUnset, catanDefaults)).toBe(1);
  });
});
