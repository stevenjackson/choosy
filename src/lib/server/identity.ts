import { dev } from '$app/env';
import { ACCESS_AUD, ACCESS_TEAM_DOMAIN } from '$app/env/private';
import type { Identity } from '#lib/ports/identity';
import { accessIdentity } from '#lib/adapters/access/identity';
import { aliasIdentity } from '#lib/adapters/alias/identity';

// Pick identity adapter based on env
export const selectIdentity = (): Identity =>
  dev ? aliasIdentity() : accessIdentity({ teamDomain: ACCESS_TEAM_DOMAIN, aud: ACCESS_AUD });
