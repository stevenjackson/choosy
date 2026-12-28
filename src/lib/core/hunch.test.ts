import { describe, expect, it } from 'vitest';
import type { GameSummary } from './game';
import { createHunch } from './hunch';
import type { RecommendationInput } from './recommend';
import type { Vote } from './votes';

const game = (
  id: number,
  name: string,
  minutes: number,
  complexity: number,
  teamMode: GameSummary['teamMode'],
  overrides: Partial<GameSummary> = {}
): GameSummary => ({
  id,
  name,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: minutes,
  maxMinutes: minutes,
  complexity,
  teamMode,
  ...overrides
});

const season1 = game(1, 'Pandemic Legacy: Season 1', 60, 2.8, 'co-op');
const season2 = game(2, 'Pandemic Legacy: Season 2', 60, 3.2, 'co-op');
const rapidResponse = game(3, 'Pandemic: Rapid Response', 20, 1.8, 'co-op');
const risk = game(4, 'Risk', 120, 2.1, 'free-for-all');
const library = [risk, rapidResponse, season2, season1];

const vote = (shown: GameSummary, overrides: Partial<Vote> = {}): Vote => ({
  id: `v${shown.id}`,
  person: 'p1',
  game: shown.id,
  trait: null,
  value: 'yes',
  time: new Date('2026-12-26T10:00:00Z'),
  ...overrides
});

const input = (votes: Vote[] = [], games = library, players = 4): RecommendationInput => ({
  personId: 'p1',
  session: { players, minutes: 240 },
  games,
  votes
});

describe('createHunch', () => {
  it('is null when no unvoted game fits the session', () => {
    expect(createHunch(input([], []), 'yes')).toBeNull();
  });

  it('is null when every game that fits has been voted on', () => {
    const votes = library.map((g) => vote(g));
    expect(createHunch(input(votes), 'yes')).toBeNull();
  });

  it('never picks a game the person has already voted on', () => {
    const votes = [vote(season1), vote(season2)];
    for (const direction of ['yes', 'no'] as const) {
      const hunch = createHunch(input(votes), direction);
      expect([season1.id, season2.id]).not.toContain(hunch?.game.id);
    }
  });

  it('never picks a game that does not fit the player count', () => {
    const solo = game(5, 'Solo Puzzle', 30, 2, 'free-for-all', { minPlayers: 1, maxPlayers: 1 });
    for (const direction of ['yes', 'no'] as const) {
      expect(createHunch(input([], [solo, risk], 4), direction)?.game.id).toBe(risk.id);
    }
  });

  it('gives a chance from 0 to 1', () => {
    for (const direction of ['yes', 'no'] as const) {
      const { chance } = createHunch(input([vote(season1)]), direction) ?? { chance: NaN };
      expect(chance).toBeGreaterThanOrEqual(0);
      expect(chance).toBeLessThanOrEqual(1);
    }
  });

  it('takes the likeliest Yes for direction yes, and the least likely for direction no', () => {
    const votes = [vote(season1)];
    const yesHunch = createHunch(input(votes), 'yes');
    const noHunch = createHunch(input(votes), 'no');
    expect(yesHunch?.chance).toBeGreaterThan(noHunch?.chance ?? Infinity);
  });

  it('guesses yes at even odds or better, and no below that', () => {
    const hunch = createHunch(input([vote(season1)]), 'yes');
    expect(hunch).not.toBeNull();
    expect(hunch?.guess).toBe((hunch?.chance ?? 0) >= 0.5 ? 'yes' : 'no');

    const low = createHunch(input([vote(season1)]), 'no');
    expect(low?.guess).toBe((low?.chance ?? 0) >= 0.5 ? 'yes' : 'no');
  });

  it('picks the game most like the one they said Yes to, for direction yes', () => {
    // Season 2 is the closest match to Season 1 among the games left to vote on.
    const hunch = createHunch(input([vote(season1)]), 'yes');
    expect(hunch?.game.id).toBe(season2.id);
  });

  it('gives the same hunch for the same votes', () => {
    const votes = [vote(season1), vote(risk, { value: 'no' })];
    expect(createHunch(input(votes), 'yes')).toEqual(createHunch(input(votes), 'yes'));
    expect(createHunch(input(votes), 'no')).toEqual(createHunch(input(votes), 'no'));
  });

  it("ignores other people's votes", () => {
    const others = [vote(season1, { person: 'p2' })];
    expect(createHunch(input(others), 'yes')).toEqual(createHunch(input([]), 'yes'));
  });
});
