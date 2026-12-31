import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameSummary } from '#lib/core/game';
import type { Vote } from '#lib/core/votes';
import { load } from './+page.server';
import type { PageData } from './$types';

// What the hook puts in locals.
let session: { id: string; players: number; minutes: number } | null;
const forSession = vi.fn();
const games: GameSummary[] = [1, 2, 3].map((id) => ({
  id,
  name: `Game ${id}`,
  minPlayers: 2,
  maxPlayers: 4,
  minMinutes: 60,
  maxMinutes: 60,
  complexity: 2.5,
  teamMode: 'co-op'
}));
vi.mock('#lib/wiring.server', () => ({
  voteStore: () => ({ forSession }),
  gameCatalog: () => ({ listGames: () => Promise.resolve(games) }),
  peopleStore: () => ({ names: () => Promise.resolve(new Map([['p1', 'Ada']])) })
}));

const vote = (id: string, person: string, overrides: Partial<Vote> = {}): Vote => ({
  id,
  person,
  game: 1,
  trait: null,
  value: 'yes',
  time: new Date('2026-12-26T10:00:00Z'),
  ...overrides
});

const loaded = async () => (await load({ locals: { session } } as never)) as PageData;

describe('internals load', () => {
  beforeEach(() => {
    session = { id: 's1', players: 4, minutes: 60 };
    forSession.mockReset().mockResolvedValue([]);
  });

  it('goes home when there is no current session', async () => {
    session = null;
    await expect(loaded()).rejects.toMatchObject({ location: '/' });
  });

  it('has no voters before anyone votes', async () => {
    expect(await loaded()).toMatchObject({ fitCount: 3, voters: [] });
  });

  it('has one entry per voter, in the order they started, each with only their own votes', async () => {
    forSession.mockResolvedValue([
      vote('v1', 'p2', { value: 'no' }),
      vote('v2', 'p1'),
      vote('v3', 'p2', { game: 2, trait: 'playtime', value: 'shorter' }),
      vote('v4', 'p2', { game: 2, trait: 'playtime', value: 'just-right' })
    ]);
    const { voters } = await loaded();
    expect(voters.map((v) => [v.name, v.votes.map((said) => said.label)])).toEqual([
      ['Unknown', ['Nope', 'Shorter', 'Just right']],
      ['Ada', ['Yes']]
    ]);
  });

  it('names the likeliest value of each fact', async () => {
    forSession.mockResolvedValue([vote('v1', 'p1')]);
    const { voters } = await loaded();
    expect(voters[0].facts.map((fact) => [fact.name, fact.best])).toEqual([
      ['Length', '1 hour'],
      ['Complexity', 'Medium'],
      ['Team mode', 'Work together']
    ]);
  });

  it('shows tied lengths as a range', async () => {
    forSession.mockResolvedValue([vote('v1', 'p1', { trait: 'playtime', value: 'shorter' })]);
    const { voters } = await loaded();
    expect(voters[0].facts[0].best).toBe('15 min to 45 min');
  });

  it('lists matches with their facts, without the games voted on', async () => {
    forSession.mockResolvedValue([vote('v1', 'p1')]);
    const { voters } = await loaded();
    expect(voters[0].top.map((match) => match.name)).toEqual(['Game 2', 'Game 3']);
    expect(voters[0].top[0].facts).toEqual(['1 hour', 'Medium', 'Work together']);
  });
});
