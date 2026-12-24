import { error } from '@sveltejs/kit';
import { ACCESS_AUD, ACCESS_TEAM_DOMAIN } from '$app/env/private';
import { verifyAccessJwt } from '#lib/server/access';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request }) => {
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) return { email: null, name: null };

  try {
    const { email, name } = await verifyAccessJwt(token, {
      teamDomain: ACCESS_TEAM_DOMAIN,
      aud: ACCESS_AUD
    });
    return { email, name: name ?? null };
  } catch {
    error(401, 'Cloudflare Access token did not verify');
  }
};
