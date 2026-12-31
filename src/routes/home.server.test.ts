import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

// What the hook puts in locals.
let session: { id: string; players: number; minutes: number } | null;
const votes = vi.fn();
const champions = vi.fn();
const listGames = vi.fn();
vi.mock('#lib/wiring.server', () => ({
  voteStore: () => ({ forSession: votes }),
  championStore: () => ({ forSession: champions }),
  gameCatalog: () => ({ listGames })
}));

const ROOT = 1;

const yesFrom = (person: string) => ({
  id: `vote-${person}`,
  person,
  game: ROOT,
  trait: null,
  value: 'yes',
  time: new Date(0)
});

// SvelteKit's redirect() throws, so capture the thrown redirect's location.
const redirectedTo = async (personId = 'mo'): Promise<string> => {
  try {
    await load({ locals: { personId, session } } as never);
  } catch (thrown) {
    const { location } = thrown as { location?: string };
    if (!location) throw thrown;
    return location;
  }
  throw new Error('expected a redirect');
};

describe('home redirect', () => {
  beforeEach(() => {
    session = { id: 'session', players: 4, minutes: 60 };
    votes.mockReset().mockResolvedValue([]);
    champions.mockReset().mockResolvedValue([]);
    listGames.mockReset().mockResolvedValue([{ id: ROOT, name: 'Root' }]);
  });

  it('goes to new when there is no current session', async () => {
    session = null;
    expect(await redirectedTo()).toBe('/new');
  });

  it('goes to pick when nobody has voted', async () => {
    expect(await redirectedTo()).toBe('/pick');
  });

  it('goes to pick when only someone else has sent a champion', async () => {
    votes.mockResolvedValue([yesFrom('mo'), yesFrom('jun')]);
    champions.mockResolvedValue([{ person: 'jun', pick: { game: ROOT, kind: 'best' } }]);
    expect(await redirectedTo('mo')).toBe('/pick');
  });

  it('goes to finale once you have sent a champion', async () => {
    votes.mockResolvedValue([yesFrom('mo'), yesFrom('jun')]);
    champions.mockResolvedValue([{ person: 'mo', pick: { game: ROOT, kind: 'best' } }]);
    expect(await redirectedTo('mo')).toBe('/finale');
  });

  it("goes to finale when you said I'm easy", async () => {
    votes.mockResolvedValue([yesFrom('mo'), yesFrom('jun')]);
    champions.mockResolvedValue([{ person: 'mo', pick: null }]);
    expect(await redirectedTo('mo')).toBe('/finale');
  });

  it('goes to winner once a lone voter crowns a king, even for a newcomer', async () => {
    votes.mockResolvedValue([yesFrom('mo')]);
    champions.mockResolvedValue([{ person: 'mo', pick: { game: ROOT, kind: 'hill' } }]);
    expect(await redirectedTo('mo')).toBe('/winner');
    expect(await redirectedTo('jun')).toBe('/winner');
  });

  it('sends a crowned king to the finale when someone else voted too', async () => {
    votes.mockResolvedValue([yesFrom('mo'), yesFrom('jun')]);
    champions.mockResolvedValue([{ person: 'mo', pick: { game: ROOT, kind: 'hill' } }]);
    expect(await redirectedTo('mo')).toBe('/finale');
  });
});
