import { selectIdentity } from '#lib/server/identity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
  const person = await selectIdentity().whoIs(event);
  return { person };
};
