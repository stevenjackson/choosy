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

const SURE = 1;
const EVEN_ODDS = 0.5;
const LONG_SHOT = 0;

describe('createHunch', () => {
  it('is null when no unvoted game fits the session', () => {
    expect(createHunch(input([], []), SURE)).toBeNull();
  });

  it('is null when every game that fits has been voted on', () => {
    const votes = library.map((g) => vote(g));
    expect(createHunch(input(votes), SURE)).toBeNull();
  });

  it('never picks a game the person has already voted on', () => {
    const votes = [vote(season1), vote(season2)];
    for (const confidence of [SURE, EVEN_ODDS, LONG_SHOT]) {
      const hunch = createHunch(input(votes), confidence);
      expect([season1.id, season2.id]).not.toContain(hunch?.game.id);
    }
  });

  it('never picks a game that does not fit the player count', () => {
    const solo = game(5, 'Solo Puzzle', 30, 2, 'free-for-all', { minPlayers: 1, maxPlayers: 1 });
    for (const confidence of [SURE, EVEN_ODDS, LONG_SHOT]) {
      expect(createHunch(input([], [solo, risk], 4), confidence)?.game.id).toBe(risk.id);
    }
  });

  it('gives a chance from 0 to 1', () => {
    for (const confidence of [SURE, EVEN_ODDS, LONG_SHOT]) {
      const { chance } = createHunch(input([vote(season1)]), confidence) ?? { chance: NaN };
      expect(chance).toBeGreaterThanOrEqual(0);
      expect(chance).toBeLessThanOrEqual(1);
    }
  });

  it('picks a surer game for higher confidence and a longer shot for lower', () => {
    const votes = [vote(season1)];
    const sure = createHunch(input(votes), 0.9)?.chance ?? NaN;
    const middling = createHunch(input(votes), 0.6)?.chance ?? NaN;
    const unsure = createHunch(input(votes), 0.4)?.chance ?? NaN;
    expect(sure).toBeGreaterThanOrEqual(middling);
    expect(middling).toBeGreaterThanOrEqual(unsure);
  });

  it('guesses yes at even odds or better, and no below that', () => {
    for (const confidence of [SURE, EVEN_ODDS, LONG_SHOT]) {
      const hunch = createHunch(input([vote(season1)]), confidence);
      expect(hunch?.guess).toBe((hunch?.chance ?? 0) >= 0.5 ? 'yes' : 'no');
    }
  });

  it('picks the game most like the one they said Yes to, when sure', () => {
    // Season 2 is the closest match to Season 1 among the games left to vote on.
    const hunch = createHunch(input([vote(season1)]), SURE);
    expect(hunch?.game.id).toBe(season2.id);
  });

  it('returns the game without anyone’s votes attached', () => {
    const hunch = createHunch(input([vote(season2, { person: 'p2' })]), SURE);
    expect(hunch && 'votes' in hunch.game).toBe(false);
  });

  it('gives the same hunch for the same votes and confidence', () => {
    const votes = [vote(season1), vote(risk, { value: 'no' })];
    for (const confidence of [SURE, EVEN_ODDS, LONG_SHOT]) {
      expect(createHunch(input(votes), confidence)).toEqual(createHunch(input(votes), confidence));
    }
  });

  it("ignores other people's votes", () => {
    const others = [vote(season1, { person: 'p2' })];
    expect(createHunch(input(others), SURE)).toEqual(createHunch(input([]), SURE));
  });
});
