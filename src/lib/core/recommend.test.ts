import { describe, expect, it } from 'vitest';
import type { RecommendationInput } from './pool';
import { traitsFor } from './recommend';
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
const input = (
  games: GameSummary[],
  session = { players: 3, minutes: 60 }
): RecommendationInput => ({
  personId,
  session,
  games,
  votes: []
});
describe('traitsFor', () => {
  it('includes a playtime trait at the estimated minutes, offering only real neighbours', () => {
    const shown = game(1, { minMinutes: 30, maxMinutes: 50 });
    const games = [shown, game(2, { minMinutes: 50, maxMinutes: 70 })];
    expect(traitsFor(shown, input(games))).toEqual([
      {
        trait: 'playtime',
        value: 40,
        options: [
          { value: 'shorter', fits: 0, left: 0 },
          { value: 'longer', fits: 1, left: 1 }
        ]
      }
    ]);
  });

  it('adds a team mode trait offering the other modes only when the game has one set', () => {
    const shown = game(1, { minMinutes: 30, maxMinutes: 50, teamMode: 'co-op' });
    const games = [shown, game(2, { teamMode: 'teams' }), game(3, { teamMode: 'teams' })];
    expect(traitsFor(shown, input(games)).filter((trait) => trait.trait === 'teamMode')).toEqual([
      {
        trait: 'teamMode',
        value: 'co-op',
        options: [
          { value: 'teams', fits: 2, left: 2 },
          { value: 'free-for-all', fits: 0, left: 0 }
        ]
      }
    ]);
    const unset = game(4, { minMinutes: 30, maxMinutes: 50 });
    expect(traitsFor(unset, input([unset])).map((trait) => trait.trait)).toEqual(['playtime']);
  });

  it('keeps the playtime trait with zero-fit options when no game is in another bucket', () => {
    const shown = game(1, { minMinutes: 30, maxMinutes: 50 });
    const games = [shown, game(2, { minMinutes: 35, maxMinutes: 45 })];
    expect(traitsFor(shown, input(games))).toEqual([
      {
        trait: 'playtime',
        value: 40,
        options: [
          { value: 'shorter', fits: 0, left: 0 },
          { value: 'longer', fits: 0, left: 0 }
        ]
      }
    ]);
  });
});
