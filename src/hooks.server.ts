import type { Handle } from '@sveltejs/kit/hooks';
import type { Person } from '#lib/core/person';
import { peopleStore, selectIdentity } from '#lib/wiring.server';

// Holds the stored person id for this browser, so later requests don't look the person up again.
const PERSON_COOKIE = 'choosy_person';

const COOKIE_OPTIONS = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax',
  maxAge: 60 * 60 * 24 * 30
} as const;

// Alias identities have no email, so they're stored as they are. Everyone else is found by email, so one person can use several devices.
const storedIdFor = async (identity: Person): Promise<string> => {
  const people = peopleStore();
  if (!identity.email) {
    await people.create(identity);
    return identity.id;
  }

  const existing = await people.findByEmail(identity.email);
  if (existing) return existing.id;

  const person = { ...identity, id: crypto.randomUUID() };
  await people.create(person);
  return person.id;
};

export const handle: Handle = async ({ event, resolve }) => {
  let personId = event.cookies.get(PERSON_COOKIE);
  if (!personId) {
    const identity = await selectIdentity().whoIs(event);
    personId = await storedIdFor(identity);
    event.cookies.set(PERSON_COOKIE, personId, COOKIE_OPTIONS);
  }
  event.locals.personId = personId;
  return resolve(event);
};
