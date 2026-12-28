import { describe, expect, it } from 'vitest';
import type { GameSummary } from './game';
import type { Vote } from './votes';
import { matchesFor } from './matches';
import type { RecommendationInput } from './recommend';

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
