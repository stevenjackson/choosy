import { redirect } from '@sveltejs/kit';
import { sessionStore } from '#lib/wiring.server';
import type { PageServerLoad } from './$types';

// Home. A current session goes to pick; otherwise start a new one.
export const load: PageServerLoad = async () => {
  const session = await sessionStore().current();
  redirect(307, session ? '/pick' : '/new');
};
