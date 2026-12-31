import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Finale, Move } from '#lib/core/finale';
import { PICK_MS } from '#lib/core/finale/knife-round';
import { PAUSE_MS } from '#lib/core/finale/round-one';
import { actions } from './+page.server';

const finale = vi.fn();
const recordMove = vi.fn();
vi.mock('#lib/wiring.server', () => ({
  sessionStore: () => ({ current: () => Promise.resolve({ id: 'session' }) }),
  championStore: () => ({
    forSession: () =>
      Promise.resolve(['mo', 'jun', 'kit'].map((person) => ({ person, pick: null })))
  }),
  finaleStore: () => ({ forSession: finale, recordMove })
}));

const ROOT = 1;
const AZUL = 2;
const RISK = 3;
const START = 1_000_000;
const move = (person: string, game: number, time: number): Move => ({ person, game, time });

// Root and Azul were saved and Risk fell. Kit has the knife in round 2.
const inRoundTwo = (...moves: Move[]): Finale => ({
  finalists: [ROOT, AZUL, RISK].map((game) => ({ game, source: 'house' })),
  rounds: [
    { started: 0, knife: null, moves: [move('mo', ROOT, 0), move('jun', AZUL, PAUSE_MS)] },
    { started: START, knife: 'kit', moves }
  ]
});

const pick = async (person: string, game: number, after: number) => {
  vi.setSystemTime(START + after);
  const body = new FormData();
  body.set('game', String(game));
  const request = new Request('http://localhost/finale?/pick', { method: 'POST', body });
  await expect(
    actions.pick({ request, locals: { personId: person } } as never)
  ).rejects.toMatchObject({ location: '/finale' });
};

describe('picking a game in a knife round', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    recordMove.mockReset().mockResolvedValue(true);
    finale.mockReset().mockResolvedValue(inRoundTwo());
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(['mo', 'kit'])('records the pick, rope or knife: %s', async (person) => {
    await pick(person, AZUL, 3000);
    expect(recordMove).toHaveBeenCalledExactlyOnceWith('session', 2, {
      person,
      game: AZUL,
      time: START + 3000
    });
  });

  it('lets someone switch', async () => {
    finale.mockResolvedValue(inRoundTwo(move('mo', ROOT, START + 1000)));
    await pick('mo', AZUL, 3000);
    expect(recordMove).toHaveBeenCalledOnce();
  });

  it('ignores a second tap on the same game', async () => {
    finale.mockResolvedValue(inRoundTwo(move('mo', ROOT, START + 1000)));
    await pick('mo', ROOT, 3000);
    expect(recordMove).not.toHaveBeenCalled();
  });

  it.each([
    ['a game that already fell', 'mo', RISK, 3000],
    ['a pick once time is up', 'mo', ROOT, PICK_MS],
    ['someone who is not playing', 'zed', ROOT, 3000]
  ])('refuses %s', async (_, person, game, after) => {
    await pick(person, game, after);
    expect(recordMove).not.toHaveBeenCalled();
  });

  it('refuses a pick when no knife round is running', async () => {
    const { finalists, rounds } = inRoundTwo();
    finale.mockResolvedValue({ finalists, rounds: rounds.slice(0, 1) });
    await pick('mo', ROOT, 3000);
    expect(recordMove).not.toHaveBeenCalled();
  });
});
