import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const current = vi.fn();
vi.mock('#lib/wiring.server', () => ({ sessionStore: () => ({ current }) }));

// SvelteKit's redirect() throws, so capture the thrown redirect's location.
const redirectedTo = async (): Promise<string> => {
  try {
    await load({} as never);
  } catch (thrown) {
    return (thrown as { location: string }).location;
  }
  throw new Error('expected a redirect');
};

describe('home redirect', () => {
  beforeEach(() => {
    current.mockReset();
  });

  it('goes to new when there is no current session', async () => {
    current.mockResolvedValue(null);
    expect(await redirectedTo()).toBe('/new');
  });

  it('goes to pick when there is a current session', async () => {
    current.mockResolvedValue({ players: 4, minutes: 60 });
    expect(await redirectedTo()).toBe('/pick');
  });
});
