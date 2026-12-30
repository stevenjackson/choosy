import { describe, expect, it } from 'vitest';
import type { GameSummary } from './game';
import { groupFit } from './matches';
import {
  championVotes,
  finalistRows,
  housePick,
  lineup,
  revealChampions,
  trapdoorOrder,
  wildcard,
  type FinaleRow,
  type Finalist
} from './finale';
import type { Champion } from './champion';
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
const rapidResponse = game(3, 'Pandemic: Rapid Response', 20, 1.8, 'co-op');
const risk = game(4, 'Risk', 120, 2.1, 'free-for-all');
const library = [risk, rapidResponse, season2, season1];

const vote = (shown: GameSummary, person = 'p1'): Vote => ({
  id: `${person}-${shown.id}`,
  person,
  game: shown.id,
  trait: null,
  value: 'yes',
  time: new Date('2026-12-26T10:00:00Z')
});

const input = (votes: Vote[], games = library, minutes = 240) => ({
  session: { players: 4, minutes },
  games,
  votes
});

describe('wildcard', () => {
  it('picks the top group fit among games nobody has voted on', () => {
    const value = input([vote(season1)]);
    const unvoted = groupFit(value).filter(({ game: shown }) => shown.id !== season1.id);

    expect(wildcard(value)).toEqual(unvoted[0].game);
  });

  it('never picks a game that has a vote, even when it has the top fit', () => {
    const value = input([vote(season1), vote(season2)]);
    const topOverall = groupFit(value)[0].game;

    expect([season1.id, season2.id]).toContain(topOverall.id);
    expect(wildcard(value)?.id).not.toBe(topOverall.id);
  });

  it('counts a vote from anyone in the group, not just one person', () => {
    const value = input([vote(season1, 'p1'), vote(rapidResponse, 'p2')]);
    const picked = wildcard(value);

    expect(picked).not.toBeNull();
    expect([season1.id, rapidResponse.id]).not.toContain(picked?.id);
  });

  it('picks a game when no one has voted yet', () => {
    const picked = wildcard(input([]));

    expect(picked).not.toBeNull();
    expect(library).toContainEqual(picked);
  });

  it('is null when every game has a vote', () => {
    const votes = library.map((shown) => vote(shown));

    expect(wildcard(input(votes))).toBeNull();
  });

  it('never picks a game that does not fit the session', () => {
    // Risk runs 120 minutes, longer than this 60 minute session, so it is not on the table.
    const votes = [vote(season1), vote(season2), vote(rapidResponse)];

    expect(wildcard(input(votes, library, 60))).toBeNull();
  });
});

describe('housePick', () => {
  it('picks the top group fit when nothing is excluded', () => {
    const value = input([vote(season1)]);

    expect(housePick(value, [])).toEqual(groupFit(value)[0].game);
  });

  it('skips excluded games and takes the next best fit', () => {
    const value = input([vote(season1)]);
    const [first, second] = groupFit(value).map(({ game: shown }) => shown);

    expect(housePick(value, [first.id])).toEqual(second);
  });

  it('skips every excluded game, not just the first', () => {
    const value = input([vote(season1)]);
    const [first, second, third] = groupFit(value).map(({ game: shown }) => shown);

    expect(housePick(value, [first.id, second.id])).toEqual(third);
  });

  it('can pick a game that has votes, unlike the wildcard', () => {
    const value = input([vote(season1)]);
    const top = groupFit(value)[0].game;

    expect(top.id).toBe(season1.id);
    expect(housePick(value, [])?.id).toBe(season1.id);
  });

  it('is null when every game is excluded', () => {
    const everyId = library.map((shown) => shown.id);

    expect(housePick(input([]), everyId)).toBeNull();
  });

  it('never picks a game that does not fit the session', () => {
    // Risk runs 120 minutes, longer than this 60 minute session, so it is not on the table.
    const value = input([], library, 60);
    const picked = housePick(value, [season1.id, season2.id, rapidResponse.id]);

    expect(picked).toBeNull();
  });
});

describe('championVotes', () => {
  const champion = (person: string, gameId: number | null): Champion => ({
    person,
    pick: gameId === null ? null : { game: gameId, kind: 'best' }
  });

  it('makes one yes vote per champion, on the champion game', () => {
    const votes = championVotes([champion('p1', 1), champion('p2', 3)], []);

    expect(votes.map(({ person, game, trait, value }) => ({ person, game, trait, value }))).toEqual(
      [
        { person: 'p1', game: 1, trait: null, value: 'yes' },
        { person: 'p2', game: 3, trait: null, value: 'yes' }
      ]
    );
  });

  it("adds nothing for an I'm easy person", () => {
    expect(championVotes([champion('p1', null)], [])).toEqual([]);
  });

  it('does not count a champion twice when the person already voted on that game', () => {
    const existing = vote(season1, 'p1');

    expect(championVotes([champion('p1', season1.id)], [existing])).toEqual([]);
  });

  it('still counts the champion when the person only answered a trait question about that game', () => {
    const traitAnswer = { ...vote(season1, 'p1'), trait: 'complexity' as const, value: 'lighter' };

    expect(championVotes([champion('p1', season1.id)], [traitAnswer])).toHaveLength(1);
  });

  it('takes a champion out of the wildcard once it counts as a vote', () => {
    const champions = [champion('p1', season1.id)];
    const base = input([]);
    const withChampions = { ...base, votes: championVotes(champions, base.votes) };

    expect(wildcard(withChampions)?.id).not.toBe(season1.id);
  });
});

describe('revealChampions', () => {
  const champion = (person: string, gameId: number | null): Champion => ({
    person,
    pick: gameId === null ? null : { game: gameId, kind: 'best' }
  });

  it('makes one champion row per game, with the game id as the row id', () => {
    expect(revealChampions([champion('p1', season1.id)], library)).toEqual([
      { id: season1.id, gameName: season1.name, senders: ['p1'], source: 'champion' }
    ]);
  });

  it('keeps every sender on a game several people sent, in pick order', () => {
    const rows = revealChampions(
      [champion('p1', season1.id), champion('p2', season1.id), champion('p3', season2.id)],
      library
    );

    expect(rows).toEqual([
      { id: season1.id, gameName: season1.name, senders: ['p1', 'p2'], source: 'champion' },
      { id: season2.id, gameName: season2.name, senders: ['p3'], source: 'champion' }
    ]);
  });

  it("has no row for an I'm easy person or a game that left the catalog", () => {
    expect(revealChampions([champion('p1', null), champion('p2', 999)], library)).toEqual([]);
  });
});

describe('finalistRows', () => {
  const champions: Champion[] = [
    { person: 'p1', pick: { game: season1.id, kind: 'best' } },
    { person: 'p2', pick: { game: season1.id, kind: 'group' } },
    { person: 'p3', pick: null }
  ];

  it('keeps the saved order and source, and lists everyone who sent each game', () => {
    const saved: Finalist[] = [
      { game: risk.id, source: 'wildcard' },
      { game: season1.id, source: 'champion' }
    ];
    expect(finalistRows(saved, champions, library)).toEqual([
      { id: risk.id, gameName: risk.name, senders: [], source: 'wildcard' },
      { id: season1.id, gameName: season1.name, senders: ['p1', 'p2'], source: 'champion' }
    ]);
  });

  it('has no row for a game that left the catalog', () => {
    expect(finalistRows([{ game: 999, source: 'house' }], champions, library)).toEqual([]);
  });
});

describe('trapdoorOrder', () => {
  const rowFor = (shown: GameSummary, source: FinaleRow['source']): FinaleRow => ({
    id: shown.id,
    gameName: shown.name,
    senders: [],
    source
  });

  it('puts the wildcard first, even when it has the best group fit', () => {
    const value = input([vote(season1)]);
    const ranked = groupFit(value).map(({ game: shown }) => shown);
    const best = ranked[0];
    const worst = ranked[ranked.length - 1];
    const rows = [rowFor(worst, 'champion'), rowFor(best, 'wildcard')];

    expect(trapdoorOrder(rows, value)[0]).toEqual(rowFor(best, 'wildcard'));
  });

  it('puts the rest lowest group fit first', () => {
    const value = input([vote(season1)]);
    const lowestFirst = groupFit(value)
      .map(({ game: shown }) => shown)
      .reverse();
    const rows = [...lowestFirst].reverse().map((shown) => rowFor(shown, 'champion'));

    expect(trapdoorOrder(rows, value).map((row) => row.id)).toEqual(
      lowestFirst.map((shown) => shown.id)
    );
  });

  it('still orders by lowest group fit when there is no wildcard', () => {
    const value = input([vote(season1)]);
    const lowestFirst = groupFit(value)
      .map(({ game: shown }) => shown)
      .reverse();
    const rows = [...lowestFirst].reverse().map((shown) => rowFor(shown, 'house'));

    expect(trapdoorOrder(rows, value).map((row) => row.id)).toEqual(
      lowestFirst.map((shown) => shown.id)
    );
  });
});

describe('lineup', () => {
  const champion = (person: string, gameId: number | null): Champion => ({
    person,
    pick: gameId === null ? null : { game: gameId, kind: 'best' }
  });

  it('lists champion games, then the wildcard and the house pick', () => {
    const rows = lineup(input([vote(season1)]), [champion('p1', season2.id)]);

    expect(rows.map((row) => row.source)).toEqual(['champion', 'wildcard', 'house']);
    expect(rows[0].gameName).toBe(season2.name);
  });

  it('never repeats a champion game as the wildcard or the house pick', () => {
    const rows = lineup(input([vote(season1)]), [
      champion('p1', season2.id),
      champion('p2', rapidResponse.id)
    ]);
    const games = rows.map((row) => row.gameName);

    expect(new Set(games).size).toBe(games.length);
    expect(games.filter((game) => game === season2.name)).toHaveLength(1);
  });

  it('gives every row a unique game id', () => {
    const rows = lineup(input([vote(season1)]), [champion('p1', season2.id), champion('p2', null)]);
    const ids = rows.map((row) => row.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('leaves out the wildcard when every game has a vote', () => {
    const rows = lineup(input(library.map((shown) => vote(shown))), []);

    expect(rows.map((row) => row.source)).not.toContain('wildcard');
  });

  it('gives the wildcard and house pick no senders, and a champion row its senders', () => {
    const rows = lineup(input([vote(season1)]), [
      champion('p1', season2.id),
      champion('p2', season2.id)
    ]);

    expect(rows[0]).toMatchObject({ senders: ['p1', 'p2'], source: 'champion' });
    for (const extra of rows.slice(1)) expect(extra.senders).toEqual([]);
  });

  it('gives every row a real game id', () => {
    const rows = lineup(input([]), []);
    const ids = rows.map((row) => row.id);

    expect(rows).toHaveLength(2);
    expect(library.map((shown) => shown.id)).toEqual(expect.arrayContaining(ids));
  });
});
