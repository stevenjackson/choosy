import { describe, expect, it } from 'vitest';
import type { GameSummary } from './game';
import { matchesFor } from './matches';
import type { RecommendationInput } from './recommend';
import { scoutDone } from './scout';
import type { Vote } from './votes';

const ME = 'p1';
const OTHER = 'p2';

// A catalog of n games, all fitting a 2 player, 4 hour session.
const catalog = (n: number): GameSummary[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `Game ${i + 1}`,
    minPlayers: 2,
    maxPlayers: 4,
    minMinutes: 30,
    maxMinutes: 60
  }));

const input = (games: GameSummary[], votes: Vote[] = [], personId = ME): RecommendationInput => ({
  personId,
  session: { players: 2, minutes: 240 },
  games,
  votes
});

const vote = (overrides: Partial<Vote> = {}): Vote => ({
  id: 'v',
  person: ME,
  game: 1,
  trait: null,
  value: 'yes',
  time: new Date(0),
  ...overrides
});

// Yes on each of the given games, by ME.
const yesOn = (...games: number[]) => games.map((game) => vote({ game, value: 'yes' }));
const justRightOn = (game: number) => vote({ game, trait: 'playtime', value: 'just-right' });

describe('scoutDone', () => {
  it('is done when every game that fits has been voted on', () => {
    const games = catalog(2);
    expect(scoutDone(input(games, yesOn(1, 2)))).toBe(true);
  });

  it('is not done with no votes', () => {
    expect(scoutDone(input(catalog(40)))).toBe(false);
  });

  it('is done after 3 cards when 30 games or fewer are left', () => {
    // A 5 game catalog is never more than 5 games left, so 3 cards is enough.
    const games = catalog(5);
    expect(scoutDone(input(games, yesOn(1, 2, 3)))).toBe(true);
  });

  it('is not done after 3 cards when more than 30 games are left', () => {
    const games = catalog(40);
    const votes = yesOn(1, 2, 3);
    expect(matchesFor(input(games, votes)).gamesInPlay).toBeGreaterThan(30);
    expect(scoutDone(input(games, votes))).toBe(false);
  });

  it('is not done with fewer than 3 cards even if few games are left', () => {
    const games = catalog(5);
    expect(scoutDone(input(games, yesOn(1, 2)))).toBe(false);
  });

  it('is done after 5 cards regardless of games left', () => {
    const games = catalog(40);
    const votes = yesOn(1, 2, 3, 4, 5);
    expect(matchesFor(input(games, votes)).gamesInPlay).toBeGreaterThan(30);
    expect(scoutDone(input(games, votes))).toBe(true);
  });

  it('is not done after 4 cards with many games left', () => {
    const games = catalog(40);
    const votes = yesOn(1, 2, 3, 4);
    expect(matchesFor(input(games, votes)).gamesInPlay).toBeGreaterThan(30);
    expect(scoutDone(input(games, votes))).toBe(false);
  });

  it('does not count just right toward the card limits', () => {
    const games = catalog(40);
    const votes = [...yesOn(1, 2), justRightOn(3), justRightOn(4), justRightOn(5), justRightOn(6)];
    expect(scoutDone(input(games, votes))).toBe(false);
  });

  it('ignores other people’s cards', () => {
    const games = catalog(40);
    const votes = yesOn(1, 2, 3, 4, 5).map((v) => ({ ...v, person: OTHER }));
    expect(scoutDone(input(games, votes))).toBe(false);
  });
});
