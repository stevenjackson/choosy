import { error } from '@sveltejs/kit';
import type { Identity } from '#lib/ports/identity';
import { verifyAccessJwt, type AccessConfig } from '#lib/server/access';

// Family identity from Cloudflare Access.
export const accessIdentity = (config: AccessConfig): Identity => ({
  async whoIs({ request }) {
    const token = request.headers.get('cf-access-jwt-assertion');
    if (!token) error(401, 'Sign in through Cloudflare Access');

    try {
      const { email, sub, name } = await verifyAccessJwt(token, config);
      return { id: sub || email, name: name ?? email, email };
    } catch {
      error(401, 'Cloudflare Access token did not verify');
    }
  }
});
