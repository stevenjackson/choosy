import { describe, expect, it } from 'vitest';
import { bestMatch, dealChampions, kingContenders, longShot, suitsEveryone } from './champion';
import type { GameSummary } from './game';
import { fitFor, groupFit } from './matches';
import type { PersonInput } from './input';
import type { Vote } from './votes';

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

const season1 = game(1, 'Pandemic Legacy: Season 1', 60, 2.8, 'co-op');
const season2 = game(2, 'Pandemic Legacy: Season 2', 60, 3.2, 'co-op');
const risk = game(3, 'Risk', 120, 2.1, 'free-for-all');
const library = [risk, season2, season1];

const vote = (shown: GameSummary, overrides: Partial<Vote> = {}): Vote => ({
  id: `v${shown.id}`,
  person: 'p1',
  game: shown.id,
  trait: null,
  value: 'yes',
  time: new Date('2026-12-28T10:00:00Z'),
  ...overrides
});

const input = (votes: Vote[], games = library, minutes = 240): PersonInput => ({
  personId: 'p1',
  session: { players: 4, minutes },
  games,
  votes
});

describe('bestMatch', () => {
  it('can be a game they said Yes to', () => {
    expect(bestMatch(input([vote(season1)]))).toEqual(season1);
  });

  it('is never a game they said Nope to, even when it fits best', () => {
    // Two rounds of "just right" on every fact outweigh the Nope, so Season 1 still has the highest fit.
    const facts = (['playtime', 'complexity', 'teamMode'] as const).map((trait) =>
      vote(season1, { trait, value: 'just-right' })
    );
    const votes = [...facts, ...facts, vote(season1, { value: 'no' })];
    const value = input(votes, [season1, risk]);
    expect(fitFor(value)[0].game).toEqual(season1);
    expect(bestMatch(value)).toEqual(risk);
  });

  it('can be a game they only answered a fact about', () => {
    const votes = [vote(risk, { trait: 'playtime', value: 'just-right' })];
    expect(bestMatch(input(votes))).toEqual(risk);
  });

  it("ignores other people's votes", () => {
    const votes = [
      vote(risk),
      vote(season1, { person: 'p2' }),
      vote(risk, { person: 'p2', value: 'no' })
    ];
    expect(bestMatch(input(votes))).toEqual(risk);
  });

  it('only offers games that fit the session', () => {
    expect(bestMatch(input([vote(risk)], library, 60))).not.toEqual(risk);
  });

  it('is null when they said Nope to every game that fits, so none are left', () => {
    expect(bestMatch(input(library.map((shown) => vote(shown, { value: 'no' }))))).toBeNull();
  });

  it('is null when no game fits', () => {
    expect(bestMatch(input([], []))).toBeNull();
  });
});

describe('suitsEveryone', () => {
  // p1 wants Season 1. The other two want Risk.
  const outvoted = [vote(season1), vote(risk, { person: 'p2' }), vote(risk, { person: 'p3' })];

  it("is the group's top game, even when this person's best match is another", () => {
    expect(bestMatch(input(outvoted))).toEqual(season1);
    expect(suitsEveryone(input(outvoted))).toEqual(risk);
  });

  it('is never a game this person said Nope to, even when it suits the group best', () => {
    const votes = [
      vote(risk, { value: 'no' }),
      vote(risk, { person: 'p2' }),
      vote(risk, { person: 'p3' }),
      vote(risk, { person: 'p4' })
    ];
    expect(groupFit(input(votes))[0].game).toEqual(risk);
    expect(suitsEveryone(input(votes))).not.toEqual(risk);
  });

  it('can be a game someone else said Nope to', () => {
    const votes = [
      vote(risk, { person: 'p2' }),
      vote(risk, { person: 'p3' }),
      vote(risk, { person: 'p4', value: 'no' })
    ];
    expect(groupFit(input(votes))[0].game).toEqual(risk);
    expect(suitsEveryone(input(votes))).toEqual(risk);
  });

  it('skips games already dealt, and takes the next best for the group', () => {
    const value = input(outvoted);
    expect(suitsEveryone(value, [risk])).toEqual(groupFit(value)[1].game);
  });

  it('is null when every game has been dealt', () => {
    expect(suitsEveryone(input(outvoted), library)).toBeNull();
  });
});

describe('longShot', () => {
  // Both are too different from Season 1 to be close, and Light co-op fits its fans better than Risk does.
  const lightCoop = game(5, 'Light co-op', 60, 1.3, 'co-op');
  const shelf = [...library, lightCoop];

  it('skips games too close to the best match, however well they fit', () => {
    const value = input([vote(season1)], shelf);
    expect(fitFor(value)[1].game).toEqual(season2);
    expect(longShot(value, season1)).toEqual(lightCoop);
  });

  it("counts the group's fit as well as their own", () => {
    const fans = ['p2', 'p3', 'p4'].map((person) => vote(risk, { person }));
    expect(longShot(input([vote(season1), ...fans], shelf), season1)).toEqual(risk);
  });

  it('skips games they have voted on, even just about one fact', () => {
    const votes = [vote(season1), vote(lightCoop, { trait: 'teamMode', value: 'just-right' })];
    expect(longShot(input(votes, shelf), season1)).toEqual(risk);
  });

  it('can be a game only someone else has voted on', () => {
    const votes = [vote(season1), vote(lightCoop, { person: 'p2' })];
    expect(longShot(input(votes, shelf), season1)).toEqual(lightCoop);
  });

  it('skips games already dealt', () => {
    expect(longShot(input([vote(season1)], shelf), season1, [lightCoop])).toEqual(risk);
  });

  it('is null when nothing is different enough', () => {
    expect(longShot(input([vote(season1)], [season1, season2]), season1)).toBeNull();
  });
});

describe('dealChampions', () => {
  const lightCoop = game(5, 'Light co-op', 60, 1.3, 'co-op');
  const quickTeams = game(6, 'Quick teams', 20, 1.2, 'teams');
  const longCoop = game(7, 'Long co-op', 120, 4.2, 'co-op');
  const shelf = [...library, lightCoop, quickTeams, longCoop];
  const votes = [vote(season1), vote(risk, { person: 'p2' }), vote(risk, { person: 'p3' })];

  it('deals the best match, then the group pick, then the long shot', () => {
    const cards = dealChampions(input(votes, shelf));
    expect(cards.map((card) => card.kind)).toEqual(['best', 'group', 'long-shot']);
    expect(cards[0].game).toEqual(season1);
    expect(cards[1].game).toEqual(risk);
  });

  it('deals three different games when the best match also suits the group best', () => {
    const value = input([vote(season1)], shelf);
    expect(suitsEveryone(value)).toEqual(bestMatch(value));
    const ids = dealChampions(value).map(({ game }) => game.id);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  });

  it('deals three more without repeating the first three', () => {
    const value = input(votes, shelf);
    const first = dealChampions(value).map(({ game }) => game);
    const second = dealChampions(value, first).map(({ game }) => game);
    expect(second.length).toBeGreaterThan(0);
    for (const game of second) expect(first).not.toContainEqual(game);
  });

  it('deals two when there is no long shot', () => {
    const cards = dealChampions(input([vote(season1)], [season1, season2]));
    expect(cards.map((card) => card.kind)).toEqual(['best', 'group']);
  });

  it('deals one when only one game is left', () => {
    expect(dealChampions(input([], [risk]))).toEqual([{ kind: 'best', game: risk }]);
  });

  it('deals nothing when they said Nope to every game that fits', () => {
    const nopes = library.map((shown) => vote(shown, { value: 'no' }));
    expect(dealChampions(input(nopes))).toEqual([]);
  });

  it('deals the same cards every time for the same votes', () => {
    const value = input(votes, shelf);
    expect(dealChampions(value)).toEqual(dealChampions(value));
  });
});

describe('kingContenders', () => {
  // Same length and team mode, each a little further from the first in complexity.
  const shelf = [1, 2, 3, 4, 5, 6, 7, 8].map((id) =>
    game(id, `Game ${id}`, 60, 1 + id * 0.2, 'co-op')
  );
  const ids = (votes: Vote[], count = 5, games = shelf) =>
    kingContenders(input(votes, games), count).map(({ id }) => id);

  it('puts the weakest match first and the strongest last', () => {
    expect(ids([vote(shelf[0])])).toEqual([5, 4, 3, 2, 1]);
  });

  it('returns as many games as asked for', () => {
    expect(ids([vote(shelf[0])], 3)).toEqual([3, 2, 1]);
  });

  it('keeps a place for a game they said Yes to, even when it is their worst fit', () => {
    const outlier = game(9, 'Outlier', 120, 4.5, 'free-for-all');
    const games = [...shelf, outlier];
    const votes = [vote(shelf[0]), vote(shelf[1]), vote(outlier)];
    expect(fitFor(input(votes, games)).at(-1)?.game).toEqual(outlier);
    const picked = ids(votes, 5, games);
    expect(picked).toHaveLength(5);
    expect(picked[0]).toBe(outlier.id);
  });

  it('keeps places for unseen games when the best matches have all been voted on', () => {
    const votes = shelf.slice(0, 5).map((shown) => vote(shown));
    const picked = ids(votes);
    const ranked = fitFor(input(votes, shelf)).map((match) => match.game.id);
    const unseen = ranked.filter((id) => id > 5);
    expect(picked.filter((id) => id > 5)).toHaveLength(2);
    expect([...picked].reverse()).toEqual(
      ranked.filter((id) => ranked.indexOf(id) < 3 || unseen.slice(0, 2).includes(id))
    );
  });

  it('fills up with voted games when there are too few unseen ones', () => {
    const votes = shelf.slice(0, 5).map((shown) => vote(shown));
    expect(ids(votes, 5, shelf.slice(0, 5))).toHaveLength(5);
  });

  it('never includes a game they said Nope to', () => {
    const votes = [vote(shelf[0]), vote(shelf[1], { value: 'no' })];
    const picked = ids(votes);
    expect(picked).toHaveLength(5);
    expect(picked).not.toContain(2);
  });

  it('returns what is left when there are fewer games than asked for', () => {
    expect(ids([], 5, shelf.slice(0, 2))).toHaveLength(2);
    expect(ids([], 5, [])).toEqual([]);
  });
});
