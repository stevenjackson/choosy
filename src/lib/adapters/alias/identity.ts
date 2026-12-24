import type { Person } from '#lib/core/person';
import type { Identity } from '#lib/ports/identity';
import { randomAliasName } from './names';

export const COOKIE = 'choosy_alias';

const ONE_DAY = 60 * 60 * 24;

const COOKIE_OPTIONS = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax',
  maxAge: ONE_DAY * 30
} as const;

const parseAlias = (raw: string | undefined): Person | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Person>;
    if (typeof parsed.id === 'string' && typeof parsed.name === 'string') {
      return { id: parsed.id, name: parsed.name };
    }
  } catch {
    // Bad cookie: fall through and issue a new alias.
  }
  return null;
};

const generatePerson = () => ({ id: crypto.randomUUID(), name: randomAliasName() });

export const aliasIdentity = (): Identity => ({
  whoIs({ cookies }) {
    const existing = parseAlias(cookies.get(COOKIE));
    if (existing) return Promise.resolve(existing);

    const person = generatePerson();
    cookies.set(COOKIE, JSON.stringify(person), COOKIE_OPTIONS);
    return Promise.resolve(person);
  }
});
