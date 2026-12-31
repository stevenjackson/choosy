import { describe, expect, it } from 'vitest';
import type { GameSummary } from './game';
import { expectedGamesLeft, matchesFor } from './matches';
import type { PersonInput } from './input';
import { nextScoutGame, scoutDone, scoutShelf, traitsFor } from './scout';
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

const input = (games: GameSummary[], votes: Vote[] = [], personId = ME): PersonInput => ({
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
  const input = (games: GameSummary[], session = { players: 3, minutes: 60 }): PersonInput => ({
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

  // Every game that could come next, whatever the random number.
  const possible = (value: PersonInput) => {
    const ids = Array.from({ length: 50 }, (_, i) => nextScoutGame(value, () => i / 50)?.id);
    return [...new Set(ids)].sort();
  };
  const long = { players: 3, minutes: 240 };
  const minutes = (id: number, length: number, overrides: Partial<GameSummary> = {}) =>
    game(id, { minMinutes: length, maxMinutes: length, ...overrides });

  it('only picks games that fit the session', () => {
    const tooManyPlayers = game(1, { minPlayers: 4, maxPlayers: 6 });
    const tooLong = minutes(2, 120);
    expect(possible(input([tooManyPlayers, tooLong, game(3)]))).toEqual([3]);
  });

  it('leaves out games they have voted on, but not games someone else has', () => {
    const votes = [vote(1), vote(2, { person: OTHER })];
    expect(possible({ ...input([game(1), game(2), game(3)]), votes })).toEqual([2, 3]);
  });

  it('is null once they have voted on every game that fits', () => {
    expect(nextScoutGame({ ...input([game(1)]), votes: [vote(1)] })).toBeNull();
  });

  describe('last tap', () => {
    const tap = (shown: number, trait: Vote['trait'], value: string, time = 10) =>
      vote(shown, {
        id: `v${shown}-${value}`,
        trait,
        value,
        time: new Date(Date.UTC(2026, 11, 26, time))
      });

    it('stays shorter after Shorter, and longer after Longer', () => {
      const games = [minutes(1, 20), minutes(2, 60), minutes(3, 120), minutes(4, 60)];
      const said = (value: string) => ({
        ...input(games, long),
        votes: [tap(2, 'playtime', value)]
      });
      expect(possible(said('shorter'))).toEqual([1]);
      expect(possible(said('longer'))).toEqual([3]);
    });

    it('takes the nearest miss when no unvoted game lies that way', () => {
      const games = [minutes(1, 20), minutes(2, 60), minutes(3, 120)];
      const votes = [tap(1, 'playtime', 'shorter')];
      expect(possible({ ...input(games, long), votes })).toEqual([2]);
    });

    it('stays in the same bucket after Just right, then takes the nearest either way', () => {
      const shown = minutes(1, 60);
      const votes = [tap(1, 'playtime', 'just-right')];
      const near = [minutes(2, 45), minutes(3, 90)];
      const far = [minutes(4, 20), minutes(5, 180)];
      const same = minutes(6, 60);
      expect(possible({ ...input([shown, ...near, ...far, same], long), votes })).toEqual([6]);
      for (const id of possible({ ...input([shown, ...near, ...far], long), votes })) {
        expect([2, 3]).toContain(id);
      }
    });

    it('goes by the latest time, not the order votes are listed in', () => {
      const games = [minutes(1, 20), minutes(2, 45), minutes(3, 60), minutes(4, 120)];
      const votes = [tap(3, 'playtime', 'longer', 12), tap(2, 'playtime', 'shorter', 11)];
      expect(possible({ ...input(games, long), votes })).toEqual([4]);
    });

    it('stays with the team mode they asked for', () => {
      const games = [
        game(1, { teamMode: 'free-for-all' }),
        game(2, { teamMode: 'co-op' }),
        game(3), // not set, so it scores as free-for-all
        game(4, { teamMode: 'teams' })
      ];
      const votes = [tap(1, 'teamMode', 'co-op')];
      expect(possible({ ...input(games), votes })).toEqual([2]);
    });

    it('reads Just right on team mode as the mode of the game it was tapped on', () => {
      const games = [
        game(1, { teamMode: 'co-op' }),
        game(2, { teamMode: 'free-for-all' }),
        game(3, { teamMode: 'co-op' })
      ];
      const votes = [tap(1, 'teamMode', 'just-right')];
      expect(possible({ ...input(games), votes })).toEqual([3]);
    });
  });

  describe('recommended players', () => {
    it('puts a game the session is too small for behind one that is fine, even on the first card', () => {
      const games = [game(1, { recommendedMinPlayers: 4 }), game(2, { recommendedMinPlayers: 3 })];
      expect(possible(input(games))).toEqual([2]);
    });

    it('counts a missing recommendation as fine', () => {
      expect(possible(input([game(1, { recommendedMinPlayers: 4 }), game(2)]))).toEqual([2]);
    });

    it('still picks a game the session is too small for when nothing else is left', () => {
      expect(possible(input([game(1, { recommendedMinPlayers: 4 })]))).toEqual([1]);
    });
  });

  describe('learning the most', () => {
    // Three of a kind, three of another, and one unlike anything else.
    const coops = [1, 2, 3].map((id) => minutes(id, 60, { teamMode: 'co-op', complexity: 2 }));
    const battles = [4, 5, 6].map((id) =>
      minutes(id, 120, { teamMode: 'free-for-all', complexity: 4 })
    );
    const oddOne = minutes(7, 10, { teamMode: 'teams', complexity: 1 });
    const games = [...coops, ...battles, oddOne];

    it('picks the game with the fewest expected games left after a Yes or Nope', () => {
      for (const value of ['yes', 'no']) {
        const voted = { ...input(games, long), votes: [vote(7, { value })] };
        const left = (id: number) => expectedGamesLeft(voted, id);
        const best = Math.min(...[1, 2, 3, 4, 5, 6].map(left));
        for (const id of possible(voted)) expect(left(id!)).toBeCloseTo(best, 9);
      }
    });

    it('moves off a kind of game after a Nope', () => {
      const voted = { ...input(games, long), votes: [vote(1, { value: 'no' })] };
      expect(possible(voted)).toEqual([4, 5, 6]);
    });
  });
});

describe('traitsFor', () => {
  const game = (id: number, overrides: Partial<GameSummary> = {}): GameSummary => ({
    id,
    name: `Game ${id}`,
    minPlayers: 2,
    maxPlayers: 4,
    minMinutes: 30,
    maxMinutes: 60,
    ...overrides
  });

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

describe('scoutShelf', () => {
  // Odd ids are quick games and even ids are long ones, so fit order differs from id order.
  const games = catalog(10).map((game) =>
    game.id % 2 === 0 ? { ...game, minMinutes: 180, maxMinutes: 180 } : game
  );
  const shorterThan = (game: number) => vote({ game, trait: 'playtime', value: 'shorter' });
  const shorterVotes = [shorterThan(2), shorterThan(4), shorterThan(6)];
  const standingIds = (value: PersonInput) =>
    scoutShelf(value)
      .filter((spine) => spine.standing)
      .map((spine) => spine.game.id);

  it('has every game standing before any votes', () => {
    expect(standingIds(input(games))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('leaves out games that do not fit the session', () => {
    const tooManyPlayers = { ...games[0], id: 11, minPlayers: 3 };
    const shelf = scoutShelf(input([...games, tooManyPlayers]));
    expect(shelf.map((spine) => spine.game.id)).not.toContain(11);
  });

  it('drops the games that fit this person least', () => {
    const standing = standingIds(input(games, shorterVotes));
    expect(standing.length).toBeLessThan(10);
    expect(standing).toEqual(expect.arrayContaining([1, 3, 5, 7, 9]));
  });

  it('keeps as many standing as there are games in play', () => {
    const value = input(games, shorterVotes);
    expect(standingIds(value)).toHaveLength(Math.round(matchesFor(value).gamesInPlay));
  });

  it('keeps every spine in id order after votes, whatever order the catalog is in', () => {
    const shelf = scoutShelf(input([...games].reverse(), shorterVotes));
    expect(shelf.map((spine) => spine.game.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('ignores other people’s votes', () => {
    const votes = shorterVotes.map((v) => ({ ...v, person: OTHER }));
    expect(scoutShelf(input(games, votes))).toEqual(scoutShelf(input(games)));
  });
});
