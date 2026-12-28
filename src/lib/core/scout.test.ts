import { describe, expect, it } from 'vitest';
import type { GameSummary } from './game';
import { matchesFor } from './matches';
import type { RecommendationInput } from './recommend';
import { nextScoutGame, scoutDone } from './scout';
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

  it('is not done after 3 cards when games left are more than a third of those that fit', () => {
    // 27 fit and all 27 are still in play after 3 cards, well over a third (9).
    const games = catalog(27);
    const votes = yesOn(1, 2, 3);
    expect(matchesFor(input(games, votes)).gamesInPlay).toBeGreaterThan(27 / 3);
    expect(scoutDone(input(games, votes))).toBe(false);
  });

  it('is not done after 3 cards with 5 games in play, since a third of 5 is under 2', () => {
    const games = catalog(5);
    const votes = yesOn(1, 2, 3);
    expect(matchesFor(input(games, votes)).gamesInPlay).toBeGreaterThan(5 / 3);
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

describe('nextScoutGame', () => {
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
  const vote = (game: number, overrides: Partial<Vote> = {}): Vote => ({
    id: `v${game}`,
    person: 'p1',
    game,
    trait: null,
    value: 'yes',
    time: new Date('2026-12-26T10:00:00Z'),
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
  it('returns null when there are no games', () => {
    expect(nextScoutGame(input([]))).toBeNull();
  });

  it('picks the game the random number lands on', () => {
    const games = [game(1), game(2), game(3)];
    expect(nextScoutGame(input(games), () => 0)?.id).toBe(1);
    expect(nextScoutGame(input(games), () => 0.5)?.id).toBe(2);
    expect(nextScoutGame(input(games), () => 0.999)?.id).toBe(3);
  });

  it('prefers the game that misses the playtime answers least when the latest vote is not a shorter or longer answer', () => {
    const games = [
      game(1, { minMinutes: 80, maxMinutes: 100 }), // estimate 90, bucket 90: one step longer than the 60 said shorter on
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game said shorter on
      game(3, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: shorter, misses by 0
      game(4, { minMinutes: 30, maxMinutes: 50 }) // voted yes below, so it can't be picked
    ];
    const answered = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [
        vote(2, { id: 'v-shorter', trait: 'playtime', value: 'shorter' }),
        vote(4, { id: 'v-yes', value: 'yes' })
      ]
    };
    expect(nextScoutGame(answered, () => 0)?.id).toBe(3);
  });

  it('penalises a just right answer on both sides, so the nearest buckets either way win', () => {
    const games = [
      game(1, { minMinutes: 20, maxMinutes: 30 }), // estimate 25, bucket 30: 2 steps below 60
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game said just right on
      game(3, { minMinutes: 30, maxMinutes: 50 }), // estimate 40, bucket 45: 1 step below, misses by 1
      game(4, { minMinutes: 90, maxMinutes: 120 }), // estimate 105, bucket 120: 2 steps above, misses by 2
      game(5, { minMinutes: 80, maxMinutes: 100 }), // estimate 90, bucket 90: 1 step above, misses by 1
      game(6, { minMinutes: 30, maxMinutes: 50 }) // voted yes below, so it can't be picked
    ];
    const answered = {
      ...input(games, { players: 3, minutes: 240 }),
      votes: [
        vote(2, { id: 'v-just-right', trait: 'playtime', value: 'just-right' }),
        vote(6, { id: 'v-yes', value: 'yes' })
      ]
    };
    expect(nextScoutGame(answered, () => 0)?.id).toBe(3);
    expect(nextScoutGame(answered, () => 0.999)?.id).toBe(5);
  });

  it('picks from the nearest bucket when just right leaves no game in the same one', () => {
    const games = [
      game(1, { minMinutes: 10, maxMinutes: 30 }), // estimate 20, bucket 20: misses by 3
      game(2, { minMinutes: 50, maxMinutes: 70 }), // estimate 60, bucket 60: the game said just right on
      game(3, { minMinutes: 30, maxMinutes: 50 }) // estimate 40, bucket 45: misses by 1
    ];
    const answered = {
      ...input(games),
      votes: [vote(2, { trait: 'playtime', value: 'just-right' })]
    };
    expect(nextScoutGame(answered, () => 0)?.id).toBe(3);
  });
});
