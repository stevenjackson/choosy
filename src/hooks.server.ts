import { redirect, type RequestEvent } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';
import type { Person } from '#lib/core/person';
import { peopleStore, selectIdentity, sessionStore } from '#lib/wiring.server';

// Holds the stored person id for this browser, so later requests don't look the person up again.
const PERSON_COOKIE = 'choosy_person';

// Holds the session this browser last loaded a page for.
const SESSION_COOKIE = 'choosy_session';

// Old pages can still post to these. /new has its own check when someone presses Start, and the others don't save votes.
const UNCHECKED_ROUTE = /^\/(new|games|api)(\/|$)/;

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

// If someone starts a new session while this browser still shows the old one, its next vote would land in the new session,
// maybe on a game that doesn't fit. So drop what it sent and go home, which leads into the new session.
const leaveOldSession = ({ cookies, locals, request, route }: RequestEvent): void => {
  const { session } = locals;
  if (!session || !route.id || UNCHECKED_ROUTE.test(route.id)) return;

  const seen = cookies.get(SESSION_COOKIE);
  if (seen === session.id) return;
  if (request.method === 'GET') cookies.set(SESSION_COOKIE, session.id, COOKIE_OPTIONS);
  else if (seen) redirect(303, '/');
};

// Dev only: test-ana.localhost is always the test player test-ana, so one browser can be several people at once.
const TEST_PLAYER_HOST = /^(test-[a-z0-9-]+)\.localhost$/;

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.session = await sessionStore().current();

  const testPlayer = dev && TEST_PLAYER_HOST.exec(event.url.hostname)?.[1];
  if (testPlayer) {
    event.locals.personId = testPlayer;
    leaveOldSession(event);
    return resolve(event);
  }

  let personId = event.cookies.get(PERSON_COOKIE);
  if (!personId) {
    const identity = await selectIdentity().whoIs(event);
    personId = await storedIdFor(identity);
    event.cookies.set(PERSON_COOKIE, personId, COOKIE_OPTIONS);
  }
  event.locals.personId = personId;
  leaveOldSession(event);
  return resolve(event);
};
