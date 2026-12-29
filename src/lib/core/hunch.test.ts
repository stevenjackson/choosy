import { describe, expect, it } from 'vitest';
import type { GameSummary } from './game';
import { createHunch, hunchForGame, nextHunch, type HunchAim } from './hunch';
import { expectedGamesLeft } from './matches';
import type { Guess } from './guesses';
import type { RecommendationInput } from './pool';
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

const AIMS: HunchAim[] = ['sure', 'leans-yes', 'leans-no', 'either'];

describe('createHunch', () => {
  it('is null when no unvoted game fits the session', () => {
    expect(createHunch(input([], []), 'sure')).toBeNull();
  });

  it('is null when every game that fits has been voted on', () => {
    const votes = library.map((g) => vote(g));
    expect(createHunch(input(votes), 'sure')).toBeNull();
  });

  it('never picks a game the person has already voted on', () => {
    const votes = [vote(season1), vote(season2)];
    for (const aim of AIMS) {
      const hunch = createHunch(input(votes), aim);
      expect([season1.id, season2.id]).not.toContain(hunch?.game.id);
    }
  });

  it('never picks a game that does not fit the player count', () => {
    const solo = game(5, 'Solo Puzzle', 30, 2, 'free-for-all', { minPlayers: 1, maxPlayers: 1 });
    for (const aim of AIMS) {
      expect(createHunch(input([], [solo, risk], 4), aim)?.game.id).toBe(risk.id);
    }
  });

  it('gives a chance from 0 to 1', () => {
    for (const aim of AIMS) {
      const { chance } = createHunch(input([vote(season1)]), aim) ?? { chance: NaN };
      expect(chance).toBeGreaterThanOrEqual(0);
      expect(chance).toBeLessThanOrEqual(1);
    }
  });

  it('is surest when aiming for sure', () => {
    const sure = createHunch(input([vote(season1)]), 'sure')?.chance ?? NaN;
    for (const aim of AIMS) {
      expect(createHunch(input([vote(season1)]), aim)?.chance).toBeLessThanOrEqual(sure);
    }
  });

  // Two clear groups, and lots of votes for the co-op one, so games lean both ways.
  const coops = [1, 2, 3, 4, 5].map((id) => game(id, `Co-op ${id}`, 60, 2 + id / 10, 'co-op'));
  const battles = [6, 7, 8].map((id) => game(id, `Battle ${id}`, 120, 3 + id / 10, 'free-for-all'));
  const mixed = [...coops, ...battles];
  const likesCoops = coops.slice(0, 3).map((shown) => vote(shown));

  it('picks the most informative game that leans the way we want', () => {
    const value = input(likesCoops, mixed);
    const unvoted = mixed.slice(3).map((shown) => hunchForGame(value, shown.id)!);
    const best = (guess: 'yes' | 'no') =>
      Math.min(
        ...unvoted
          .filter((hunch) => hunch.guess === guess)
          .map((hunch) => expectedGamesLeft(value, hunch.game.id))
      );
    const leansYes = createHunch(value, 'leans-yes');
    const leansNo = createHunch(value, 'leans-no');
    expect(leansYes?.guess).toBe('yes');
    expect(leansNo?.guess).toBe('no');
    expect(expectedGamesLeft(value, leansYes!.game.id)).toBeCloseTo(best('yes'), 9);
    expect(expectedGamesLeft(value, leansNo!.game.id)).toBeCloseTo(best('no'), 9);
  });

  it('takes the most informative game when none leans the way we want', () => {
    const value = input(likesCoops, [...coops.slice(0, 3), ...battles]);
    const hunch = createHunch(value, 'leans-yes');
    expect(hunch?.guess).toBe('no');
    expect(hunch).toEqual(createHunch(value, 'either'));
  });

  it('skips games recommended for more players while others are left', () => {
    const short = { ...season2, recommendedMinPlayers: 6 };
    const votes = [vote(season1)];
    for (const aim of AIMS) {
      expect(createHunch(input(votes, [season1, short, risk]), aim)?.game.id).toBe(risk.id);
      expect(createHunch(input(votes, [season1, short]), aim)?.game.id).toBe(short.id);
    }
  });

  it('guesses yes at even odds or better, and no below that', () => {
    for (const aim of AIMS) {
      const hunch = createHunch(input([vote(season1)]), aim);
      expect(hunch?.guess).toBe((hunch?.chance ?? 0) >= 0.5 ? 'yes' : 'no');
    }
  });

  it('picks the game most like the one they said Yes to, when sure', () => {
    // Season 2 is the closest match to Season 1 among the games left to vote on.
    const hunch = createHunch(input([vote(season1)]), 'sure');
    expect(hunch?.game.id).toBe(season2.id);
  });

  it('returns the game without anyone’s votes attached', () => {
    const hunch = createHunch(input([vote(season2, { person: 'p2' })]), 'sure');
    expect(hunch && 'votes' in hunch.game).toBe(false);
  });

  it('gives the same hunch for the same votes and aim', () => {
    const votes = [vote(season1), vote(risk, { value: 'no' })];
    for (const aim of AIMS) {
      expect(createHunch(input(votes), aim)).toEqual(createHunch(input(votes), aim));
    }
  });

  it("ignores other people's votes", () => {
    const others = [vote(season1, { person: 'p2' })];
    expect(createHunch(input(others), 'sure')).toEqual(createHunch(input([]), 'sure'));
  });
});

const guessOf = (
  hunch: { game: GameSummary; guess: 'yes' | 'no'; chance: number },
  person = 'p1'
): Guess => ({
  person,
  game: hunch.game.id,
  guess: hunch.guess,
  chance: hunch.chance
});

describe('nextHunch', () => {
  it('starts with a sure hunch when no guesses are stored', () => {
    expect(nextHunch({ ...input(), guesses: [] })).toEqual(createHunch(input(), 'sure'));
  });

  it('then gives one that leans Yes, after their vote on the first', () => {
    const first = createHunch(input(), 'sure');
    if (!first) throw new Error('expected a first hunch');
    const votes = [vote(first.game, { value: 'yes' })];
    const second = nextHunch({ ...input(votes), guesses: [guessOf(first)] });
    expect(second).toEqual(createHunch(input(votes), 'leans-yes'));
  });

  it('then gives one that leans No, then whichever teaches the most once the round is past three', () => {
    const first = createHunch(input(), 'sure');
    if (!first) throw new Error('expected a first hunch');
    const votes1 = [vote(first.game)];
    const second = createHunch(input(votes1), 'leans-yes');
    if (!second) throw new Error('expected a second hunch');
    const votes2 = [...votes1, vote(second.game, { value: 'no' })];
    const third = nextHunch({ ...input(votes2), guesses: [guessOf(first), guessOf(second)] });
    if (!third) throw new Error('expected a third hunch');
    expect(third).toEqual(createHunch(input(votes2), 'leans-no'));

    const votes3 = [...votes2, vote(third.game)];
    const done = [guessOf(first), guessOf(second), guessOf(third)];
    expect(nextHunch({ ...input(votes3), guesses: done })).toEqual(
      createHunch(input(votes3), 'either')
    );
  });

  it("counts only this person's guesses", () => {
    const others: Guess[] = [{ person: 'p2', game: season1.id, guess: 'yes', chance: 1 }];
    expect(nextHunch({ ...input(), guesses: others })).toEqual(createHunch(input(), 'sure'));
  });
});

describe('hunchForGame', () => {
  it('gives the same guess and chance createHunch gave for that game', () => {
    const picked = createHunch(input([vote(season1)]), 'leans-yes');
    if (!picked) throw new Error('expected a hunch');
    expect(hunchForGame(input([vote(season1)]), picked.game.id)).toEqual(picked);
  });

  it('is null for a game the person has already voted on', () => {
    expect(hunchForGame(input([vote(season1)]), season1.id)).toBeNull();
  });

  it('is null for a game that does not fit the player count', () => {
    const solo = game(5, 'Solo Puzzle', 30, 2, 'free-for-all', { minPlayers: 1, maxPlayers: 1 });
    expect(hunchForGame(input([], [solo, risk], 4), solo.id)).toBeNull();
  });

  it('is null for a game that is not in the library', () => {
    expect(hunchForGame(input(), 999)).toBeNull();
  });
});
