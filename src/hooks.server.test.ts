import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';
import type { Person } from '#lib/core/person';
import { handle } from './hooks.server';

const whoIs = vi.fn();
const findByEmail = vi.fn();
const create = vi.fn();
const current = vi.fn();
vi.mock('#lib/wiring.server', () => ({
  selectIdentity: () => ({ whoIs }),
  peopleStore: () => ({ findByEmail, create }),
  sessionStore: () => ({ current })
}));

const COOKIE = 'choosy_person';
const SESSION = 'choosy_session';

const resetMocks = () => {
  whoIs.mockReset();
  findByEmail.mockReset();
  create.mockReset();
  current.mockReset().mockResolvedValue(null);
};

// Runs handle with a cookie jar seeded from initial. Returns the jar so tests can check what was stored.
const run = async (initial: Record<string, string> = {}, method = 'GET', route = '/') => {
  const cookies = new Map(Object.entries(initial));
  const locals = {} as App.Locals;
  const event = {
    locals,
    request: { method },
    route: { id: route },
    url: new URL('http://localhost/'),
    cookies: {
      get: (name: string) => cookies.get(name),
      set: (name: string, value: string) => {
        cookies.set(name, value);
      }
    }
  } as unknown as RequestEvent;
  const resolve = vi.fn(() => new Response('ok'));

  await handle({ event, resolve } as unknown as Parameters<typeof handle>[0]);
  return { cookies, locals, resolve };
};

describe('handle', () => {
  beforeEach(resetMocks);

  it('leaves a browser that already has a person cookie alone', async () => {
    const { cookies, locals } = await run({ [COOKIE]: 'existing-id' });

    expect(whoIs).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(cookies.get(COOKIE)).toBe('existing-id');
    expect(locals.personId).toBe('existing-id');
  });

  it('stores an alias person and sets their id in the cookie', async () => {
    whoIs.mockResolvedValue({ id: 'alias-id', name: 'Purple Meeple' });

    const { cookies } = await run();

    expect(findByEmail).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledWith({ id: 'alias-id', name: 'Purple Meeple' });
    expect(cookies.get(COOKIE)).toBe('alias-id');
  });

  it('reuses the stored id when an email is already known', async () => {
    whoIs.mockResolvedValue({ id: 'access-sub', name: 'Mo', email: 'mo@example.com' });
    findByEmail.mockResolvedValue({ id: 'stored-id', name: 'Mo', email: 'mo@example.com' });

    const { cookies } = await run();

    expect(findByEmail).toHaveBeenCalledWith('mo@example.com');
    expect(create).not.toHaveBeenCalled();
    expect(cookies.get(COOKIE)).toBe('stored-id');
  });

  it('creates a new person with their own id when the email is new', async () => {
    whoIs.mockResolvedValue({ id: 'access-sub', name: 'Priya', email: 'priya@example.com' });
    findByEmail.mockResolvedValue(null);

    const { cookies } = await run();

    const created = create.mock.calls[0][0] as Person;
    expect(created).toMatchObject({ name: 'Priya', email: 'priya@example.com' });
    expect(created.id).toBeTruthy();
    expect(created.id).not.toBe('access-sub');
    expect(cookies.get(COOKIE)).toBe(created.id);
  });
});

describe('when someone else starts a new session', () => {
  const onOldSession = { [COOKIE]: 'mo', [SESSION]: 'old' };

  beforeEach(() => {
    resetMocks();
    current.mockResolvedValue({ id: 'new' });
  });

  it('drops a vote from the old session and goes home', async () => {
    await expect(run(onOldSession, 'POST', '/scout/[game]')).rejects.toMatchObject({
      status: 303,
      location: '/'
    });
  });

  it('follows the new session once a page loads', async () => {
    const { cookies } = await run(onOldSession, 'GET', '/pick');
    expect(cookies.get(SESSION)).toBe('new');
  });

  it('hands the current session to the page', async () => {
    const { locals } = await run(onOldSession);
    expect(locals.session).toEqual({ id: 'new' });
  });

  it('lets a vote for the current session through', async () => {
    const { resolve } = await run({ ...onOldSession, [SESSION]: 'new' }, 'POST', '/scout/[game]');
    expect(resolve).toHaveBeenCalled();
  });

  it.each(['/new', '/games/[id]/edit', '/api/pick-for-us'])('leaves %s alone', async (route) => {
    const { resolve } = await run(onOldSession, 'POST', route);
    expect(resolve).toHaveBeenCalled();
  });

  it("keeps the old session while looking at setup, so going back to an old game still can't vote", async () => {
    const { cookies } = await run(onOldSession, 'GET', '/new');
    expect(cookies.get(SESSION)).toBe('old');
  });
});
