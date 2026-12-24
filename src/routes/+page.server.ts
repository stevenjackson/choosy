import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Home. Once sessions exist, this sends people to an open session instead.
export const load: PageServerLoad = () => {
  redirect(307, '/new');
};
