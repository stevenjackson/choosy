import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Finale } from '#lib/core/finale';
import { COUNTDOWN_MS } from '#lib/core/finale/round-one';
import { actions } from './+page.server';

// What the hook puts in locals.
let session: { id: string; players: number; minutes: number } | null;
const champions = vi.fn();
const finale = vi.fn();
const recordMove = vi.fn();
vi.mock('#lib/wiring.server', () => ({
  championStore: () => ({ forSession: champions }),
  finaleStore: () => ({ forSession: finale, recordMove })
}));

const START = 1_000_000;
const WILD = 1;
const ROOT = 2;
const AZUL = 3;

const STARTED: Finale = {
  finalists: [
    { game: ROOT, source: 'champion' },
    { game: WILD, source: 'wildcard' },
    { game: AZUL, source: 'champion' }
  ],
  rounds: [{ started: START, knife: null, moves: [] }]
};

// The action always ends in a redirect, which SvelteKit throws.
const save = async (person: string, game: number, after: number): Promise<string> => {
  vi.setSystemTime(START + after);
  const body = new FormData();
  body.set('game', String(game));
  const request = new Request('http://localhost/finale?/save', { method: 'POST', body });
  try {
    await actions.save({ request, locals: { personId: person, session } } as never);
  } catch (thrown) {
    const { location } = thrown as { location?: string };
    if (!location) throw thrown;
    return location;
  }
  throw new Error('expected a redirect');
};

describe('saving a game from the trapdoor', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    recordMove.mockReset().mockResolvedValue(true);
    session = { id: 'session', players: 4, minutes: 60 };
    champions.mockReset().mockResolvedValue([
      { person: 'mo', pick: { game: ROOT, kind: 'best' } },
      { person: 'jun', pick: { game: AZUL, kind: 'best' } }
    ]);
    finale.mockReset().mockResolvedValue(STARTED);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('records the save with the time it arrived', async () => {
    expect(await save('jun', ROOT, 3000)).toBe('/finale');
    expect(recordMove).toHaveBeenCalledExactlyOnceWith('session', 1, {
      person: 'jun',
      game: ROOT,
      time: START + 3000
    });
  });

  it.each([
    ['your own champion', 'mo', ROOT, 3000],
    ['a game that is not up yet', 'jun', WILD, 3000],
    ['a game whose countdown ran out', 'jun', ROOT, COUNTDOWN_MS],
    ['someone who is not playing', 'kim', ROOT, 3000]
  ])('refuses %s', async (_, person, game, after) => {
    expect(await save(person, game, after)).toBe('/finale');
    expect(recordMove).not.toHaveBeenCalled();
  });

  it('refuses a second save by the same person', async () => {
    const saved: Finale = {
      finalists: STARTED.finalists,
      rounds: [
        { started: START, knife: null, moves: [{ person: 'jun', game: ROOT, time: START + 1000 }] }
      ]
    };
    finale.mockResolvedValue(saved);
    await save('jun', WILD, 4000);
    expect(recordMove).not.toHaveBeenCalled();
  });

  it('does nothing when the finale has not started', async () => {
    finale.mockResolvedValue(null);
    expect(await save('jun', ROOT, 3000)).toBe('/finale');
    expect(recordMove).not.toHaveBeenCalled();
  });
});
