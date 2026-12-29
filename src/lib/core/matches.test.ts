import { describe, expect, it } from 'vitest';
import type { GameSummary } from './game';
import type { Vote } from './votes';
import { expectedGamesLeft, fitFor, groupFit, matchesFor } from './matches';
import type { RecommendationInput } from './pool';
import { similarity } from './similarity';

const game = (
  id: number,
  name: string,
  minutes: number,
  complexity: number,
  teamMode: GameSummary['teamMode']
): GameSummary => ({
  id,
  name,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: minutes,
  maxMinutes: minutes,
  complexity,
  teamMode
});

// Values from data/games.json and data/traits.json, except that every game seats 2 to 4.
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

const input = (votes: Vote[], games = library, minutes = 240): RecommendationInput => ({
  personId: 'p1',
  session: { players: 4, minutes },
  games,
  votes
});

const topNames = (value: RecommendationInput) => matchesFor(value).top.map((m) => m.game.name);
const shareOf = (value: RecommendationInput, wanted: GameSummary) =>
  matchesFor(value).top.find((m) => m.game.id === wanted.id)?.share ?? NaN;

describe('matchesFor', () => {
  it('treats every game that fits as equally likely before any votes', () => {
    const { top, gamesInPlay } = matchesFor(input([]));
    expect(top.map((m) => m.share)).toEqual([0.25, 0.25, 0.25, 0.25]);
    expect(gamesInPlay).toBeCloseTo(4, 6);
  });

  it('is empty when no game fits', () => {
    expect(matchesFor(input([], []))).toEqual({ top: [], gamesInPlay: 0 });
  });

  it('ranks games by how alike they are to a Yes, and leaves out the voted game', () => {
    expect(topNames(input([vote(season1)]))).toEqual([
      'Pandemic Legacy: Season 2',
      'Pandemic: Rapid Response',
      'Risk'
    ]);
  });

  it('has fewer games in play after a Yes', () => {
    expect(matchesFor(input([vote(season1)])).gamesInPlay).toBeLessThan(4);
  });

  it('moves games like a Nope down', () => {
    const top = topNames(input([vote(season1, { value: 'no' })]));
    expect(top.at(-1)).toBe('Pandemic Legacy: Season 2');
  });

  it('keeps both kinds of game alive after two very different Yeses', () => {
    const nearShort = game(5, 'Near the short one', 20, 2.0, 'co-op');
    const nearLong = game(6, 'Near the long one', 120, 2.3, 'free-for-all');
    const between = game(7, 'Between them', 60, 2.0, 'teams');
    const top = topNames(
      input([vote(rapidResponse), vote(risk)], [...library, nearShort, nearLong, between])
    );
    expect(top.indexOf('Near the short one')).toBeLessThan(top.indexOf('Between them'));
    expect(top.indexOf('Near the long one')).toBeLessThan(top.indexOf('Between them'));
  });

  it('halves a game for each step it misses a trait answer by', () => {
    // Shorter than 60 min: Rapid Response misses by 0, Season 2 (60 min) by 1.
    const shorter = input([vote(season1, { trait: 'playtime', value: 'shorter' })]);
    expect(shareOf(shorter, season2) / shareOf(shorter, rapidResponse)).toBeCloseTo(0.5, 6);
  });

  it('ignores votes that belong to someone else', () => {
    expect(matchesFor(input([vote(season1, { person: 'p2' })]))).toEqual(matchesFor(input([])));
  });

  it('gives the same answer whatever order the votes come in', () => {
    const votes = [vote(season1), vote(risk, { value: 'no' })];
    expect(topNames(input(votes))).toEqual(topNames(input([...votes].reverse())));
  });

  it('ignores a vote on a game that has left the catalog', () => {
    const gone = game(99, 'Gone', 60, 3, 'co-op');
    expect(matchesFor(input([vote(gone)]))).toEqual(matchesFor(input([])));
  });

  it('only holds games that fit the session, but still learns from votes on ones that do not', () => {
    const result = matchesFor(input([vote(risk)], library, 60));
    expect(result.top.map((m) => m.game.name)).not.toContain('Risk');
    expect(result.gamesInPlay).toBeLessThan(3);
  });

  it('holds no more than the limit', () => {
    expect(matchesFor(input([]), 2).top).toHaveLength(2);
  });
});

describe('groupFit', () => {
  const scoreOf = (votes: Vote[], wanted: GameSummary) =>
    groupFit(input(votes)).find((m) => m.game.id === wanted.id)?.score ?? NaN;
  // One person's fit as a fraction of their own best.
  const scaled = (votes: Vote[], personId: string, wanted: GameSummary) => {
    const matches = fitFor({ ...input(votes), personId });
    return (matches.find((m) => m.game.id === wanted.id)?.share ?? NaN) / matches[0].share;
  };

  it('scores every game the same before any votes', () => {
    expect(groupFit(input([])).map((m) => m.score)).toEqual([1, 1, 1, 1]);
  });

  it('is empty when no game fits', () => {
    expect(groupFit(input([vote(risk)], []))).toEqual([]);
  });

  it("ranks games in the same order as one voter's own fit", () => {
    const value = input([vote(season1)]);
    expect(groupFit(value).map((m) => m.game)).toEqual(fitFor(value).map((m) => m.game));
    expect(groupFit(value)[0].score).toBeCloseTo(1, 6);
  });

  it('blends the average with the least happy person', () => {
    const votes = [vote(season1), vote(risk, { person: 'p2' })];
    const a = scaled(votes, 'p1', risk);
    const b = scaled(votes, 'p2', risk);
    expect(a).toBeLessThan(b);
    expect(scoreOf(votes, risk)).toBeCloseTo((0.7 * (a + b)) / 2 + 0.3 * a, 6);
  });

  it('gives a person no extra say for voting more', () => {
    // However often p1 votes, p2's favorite keeps p2's full half of the average: 0.7 / 2.
    const votes = [vote(season1), vote(season2), vote(rapidResponse), vote(risk, { person: 'p2' })];
    expect(scaled(votes, 'p2', risk)).toBe(1);
    expect(scoreOf(votes, risk)).toBeGreaterThanOrEqual(0.35);
  });

  it('includes games people have voted on', () => {
    expect(groupFit(input([vote(season1)]))[0].game).toEqual(season1);
  });

  it('only holds games that fit the session', () => {
    const games = groupFit(input([vote(risk)], library, 60)).map((m) => m.game);
    expect(games).toHaveLength(3);
    expect(games).not.toContain(risk);
  });
});

describe('expectedGamesLeft', () => {
  const gamesInPlay = (votes: Vote[], games = library) =>
    matchesFor(input(votes, games)).gamesInPlay;

  it('averages the games left after a Yes and after a Nope, by how likely each is', () => {
    // Two games with nothing in common, so before any votes each is as likely as the other.
    // Asked about Risk: a Yes comes 95% of the time if they want Risk, and rarely if they want the other.
    const pair = [risk, rapidResponse];
    const yesIfOther = 0.05 + 0.9 * similarity(rapidResponse, risk);
    const chance = (0.95 + yesIfOther) / 2;
    expect(expectedGamesLeft(input([], pair), risk.id)).toBeCloseTo(
      chance * gamesInPlay([vote(risk)], pair) +
        (1 - chance) * gamesInPlay([vote(risk, { value: 'no' })], pair),
      6
    );
  });

  it('is lower for a game that splits the shelf than for one unlike everything else', () => {
    const twins = [1, 2, 3].map((id) => game(id, `Co-op ${id}`, 60, 2, 'co-op'));
    const others = [4, 5, 6].map((id) => game(id, `Battle ${id}`, 120, 4, 'free-for-all'));
    const oddOne = game(7, 'Odd one', 10, 1, 'teams');
    const value = input([], [...twins, ...others, oddOne]);
    expect(expectedGamesLeft(value, 1)).toBeLessThan(expectedGamesLeft(value, 7));
  });

  it('takes earlier votes into account', () => {
    const before = expectedGamesLeft(input([]), risk.id);
    expect(expectedGamesLeft(input([vote(season1)]), risk.id)).toBeLessThan(before);
  });

  it("ignores other people's votes", () => {
    const theirs = [vote(season1, { person: 'p2' })];
    expect(expectedGamesLeft(input(theirs), risk.id)).toBe(expectedGamesLeft(input([]), risk.id));
  });

  it('learns nothing from a game that is not in the catalog', () => {
    expect(expectedGamesLeft(input([]), 99)).toBeCloseTo(gamesInPlay([]), 6);
  });

  it('is 0 when no game fits', () => {
    expect(expectedGamesLeft(input([], []), risk.id)).toBe(0);
  });
});

describe('recommended players', () => {
  // The session has 4 players. These two are the same kind of game, but one is best with 6.
  const fine = game(10, 'Fine with 4', 60, 2, 'co-op');
  const short = { ...game(11, 'Best with 6', 60, 2, 'co-op'), recommendedMinPlayers: 6 };

  it('halves a game for each player the session is short', () => {
    const value = input([], [short, fine]);
    expect(shareOf(value, short) / shareOf(value, fine)).toBeCloseTo(0.25, 6);
  });

  it('leaves a game alone when the session has enough players, or no minimum is set', () => {
    const enough = { ...short, recommendedMinPlayers: 4 };
    const value = input([], [enough, fine]);
    expect(shareOf(value, enough)).toBeCloseTo(shareOf(value, fine), 6);
  });

  it('lowers a game but never rules it out, so votes can still lift it', () => {
    const value = input([vote(short)], [short, risk]);
    expect(fitFor(value)[0].game).toEqual(short);
  });

  it('counts in the group fit, with or without votes', () => {
    const scores = (votes: Vote[]) => {
      const found = groupFit(input(votes, [short, fine]));
      return found.map((m) => [m.game.id, m.score]);
    };
    expect(scores([])).toEqual([
      [fine.id, 1],
      [short.id, 0.25]
    ]);
    const voted = scores([vote(season1), vote(season1, { person: 'p2' })]);
    expect(voted.map(([id]) => id)).toEqual([fine.id, short.id]);
    expect(voted[1][1]).toBeCloseTo(0.25, 6);
  });
});
