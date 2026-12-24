import { describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';
import { aliasIdentity, COOKIE } from './identity';

const fakeCookies = (initial: Record<string, string> = {}) => {
  const jar = new Map(Object.entries(initial));
  const set = vi.fn((name: string, value: string) => {
    jar.set(name, value);
  });
  return {
    cookies: { get: (name: string) => jar.get(name), set } as unknown as RequestEvent['cookies'],
    set
  };
};

describe('aliasIdentity', () => {
  it('issues a new alias and stores it in a cookie when none exists', async () => {
    const { cookies, set } = fakeCookies();
    const person = await aliasIdentity().whoIs({ cookies } as RequestEvent);

    expect(person?.name).toMatch(/^\w+ \w+$/);
    expect(set).toHaveBeenCalledWith(
      COOKIE,
      JSON.stringify(person),
      expect.objectContaining({ httpOnly: true, path: '/' })
    );
  });

  it('returns the same alias for the same cookie', async () => {
    const first = fakeCookies();
    const issued = await aliasIdentity().whoIs({
      cookies: first.cookies
    } as RequestEvent);

    const again = fakeCookies({ [COOKIE]: JSON.stringify(issued) });
    const reused = await aliasIdentity().whoIs({
      cookies: again.cookies
    } as RequestEvent);

    expect(reused).toEqual(issued);
    expect(again.set).not.toHaveBeenCalled();
  });

  it('replaces a corrupt cookie with a fresh alias', async () => {
    const { cookies, set } = fakeCookies({ [COOKIE]: '{not json' });
    const person = await aliasIdentity().whoIs({ cookies } as RequestEvent);

    expect(person?.id).toBeTruthy();
    expect(set).toHaveBeenCalled();
  });
});
