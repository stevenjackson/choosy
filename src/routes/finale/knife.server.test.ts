import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Finale, Move } from '#lib/core/finale';
import { PICK_MS, REVEAL_MS } from '#lib/core/finale/knife-round';
import { PAUSE_MS } from '#lib/core/finale/round-one';
import { load, type FinaleData } from './+page.server';

const finale = vi.fn();
vi.mock('#lib/wiring.server', () => ({
  sessionStore: () => ({ current: () => Promise.resolve({ id: 's', players: 4, minutes: 60 }) }),
  championStore: () => ({
    forSession: () => Promise.resolve(PLAYERS.map((person) => ({ person, pick: null })))
  }),
  voteStore: () => ({ forSession: () => Promise.resolve([]) }),
  gameCatalog: () => ({ listGames: () => Promise.resolve(GAMES) }),
  peopleStore: () => ({ names: () => Promise.resolve(NAMES) }),
  finaleStore: () => ({ forSession: finale })
}));

const ROOT = 1;
const AZUL = 2;
const RISK = 3;
const GAMES = [
  { id: ROOT, name: 'Root' },
  { id: AZUL, name: 'Azul' },
  { id: RISK, name: 'Risk' }
];

// Ids look nothing like names, so an id in the page data is easy to spot.
const PLAYERS = ['id-priya', 'id-mo', 'id-jun', 'id-kit'];
const WATCHER = 'id-zed';
const NAMES = new Map([
  ['id-priya', 'Priya'],
  ['id-mo', 'Mo'],
  ['id-jun', 'Jun'],
  ['id-kit', 'Kit'],
  [WATCHER, 'Zed']
]);

const START = 1_000_000;
const move = (person: string, game: number, time: number): Move => ({ person, game, time });

// Two ropes on Root and one on Azul. Kit has the knife and cuts Mo's rope, the last one on Root. Risk falls.
const picks = [
  move('id-priya', ROOT, START + 100),
  move('id-mo', ROOT, START + 200),
  move('id-jun', AZUL, START + 300),
  move('id-kit', ROOT, PICK_MS + START - 1)
];

// The page data one person gets, some time into round 2. Every game was saved in round 1.
const seenBy = async (
  viewer: string,
  after: number,
  { moves = picks, knife = 'id-kit' } = {}
): Promise<FinaleData> => {
  vi.setSystemTime(START + after);
  const started: Finale = {
    finalists: GAMES.map(({ id }) => ({ game: id, source: 'house' })),
    rounds: [
      {
        started: 0,
        knife: null,
        moves: [
          move('id-priya', ROOT, 0),
          move('id-mo', AZUL, PAUSE_MS),
          move('id-jun', RISK, 2 * PAUSE_MS)
        ]
      },
      { started: START, knife, moves: moves.filter(({ time }) => time <= START + after) }
    ]
  };
  finale.mockResolvedValue(started);
  return load({ locals: { personId: viewer }, depends: () => undefined } as never);
};

describe('the knife round, as each phone sees it', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows who has picked, but not what', async () => {
    expect(await seenBy('id-priya', 250)).toEqual({
      phase: 'knife',
      games: GAMES.map(({ id, name }) => ({ id, game: name, holder: 'House pick' })),
      lastRound: false,
      msLeft: PICK_MS - 250,
      youHold: 'rope',
      yourPick: ROOT,
      players: [
        { name: 'You', picked: true },
        { name: 'Mo', picked: true },
        { name: 'Jun', picked: false },
        { name: 'Kit', picked: false }
      ],
      reveal: null
    });
  });

  it('tells the knife holder, and nobody else', async () => {
    expect(await seenBy('id-kit', 250)).toMatchObject({ youHold: 'knife', yourPick: null });
    expect(await seenBy('id-mo', 250)).toMatchObject({ youHold: 'rope' });
    expect(await seenBy(WATCHER, 250)).toMatchObject({ youHold: null, yourPick: null });
  });

  it('shows rope counts, the cut and what falls at the reveal', async () => {
    const reveal = {
      ropes: [
        { game: ROOT, count: 2 },
        { game: AZUL, count: 1 },
        { game: RISK, count: 0 }
      ],
      cut: ROOT,
      fallen: [RISK]
    };
    expect(await seenBy('id-mo', PICK_MS)).toMatchObject({
      games: [{ id: ROOT }, { id: AZUL }, { id: RISK }],
      reveal: { ...reveal, yourRopeCut: true }
    });
    expect(await seenBy('id-priya', PICK_MS)).toMatchObject({
      reveal: { ...reveal, yourRopeCut: false }
    });
  });

  it('goes to the intermission once the reveal ends', async () => {
    expect(await seenBy('id-mo', PICK_MS + REVEAL_MS)).toMatchObject({
      phase: 'intermission',
      remaining: [{ id: ROOT }, { id: AZUL }]
    });
  });

  it('looks the same to everyone else, whoever has the knife', async () => {
    const kitHasIt = await seenBy('id-priya', 250, { knife: 'id-kit' });
    expect(await seenBy('id-priya', 250, { knife: 'id-mo' })).toEqual(kitHasIt);
  });

  it.each([
    ['while picking', 250],
    ['at the reveal', PICK_MS]
  ])('never sends a person id %s', async (_, after) => {
    for (const viewer of [...PLAYERS, WATCHER]) {
      expect(JSON.stringify(await seenBy(viewer, after))).not.toContain('id-');
    }
  });

  it('never says whose rope is whose at the reveal', async () => {
    for (const viewer of [...PLAYERS, WATCHER]) {
      const { reveal } = (await seenBy(viewer, PICK_MS)) as { reveal: unknown };
      const data = JSON.stringify(reveal);
      for (const name of NAMES.values()) expect(data).not.toContain(name);
    }
  });
});
