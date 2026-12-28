import { redirect } from '@sveltejs/kit';
import { sessionStore } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const session = await sessionStore().current();
  if (!session) redirect(303, '/');

  return { setup: session };
};
