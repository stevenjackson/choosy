// Chooses which adapter backs each port. Routes import from here, never from adapters.
import { env } from 'cloudflare:workers';
import { dev } from '$app/env';
import { ACCESS_AUD, ACCESS_TEAM_DOMAIN } from '$app/env/private';
import type { GameCatalog } from '#lib/ports/games';
import type { Identity } from '#lib/ports/identity';
import { accessIdentity } from '#lib/adapters/access/identity';
import { aliasIdentity } from '#lib/adapters/alias/identity';
import { d1GameCatalog } from '#lib/adapters/d1/games';

export const gameCatalog = (): GameCatalog => d1GameCatalog(env.DB);

// Pick identity adapter based on env
export const selectIdentity = (): Identity =>
  dev ? aliasIdentity() : accessIdentity({ teamDomain: ACCESS_TEAM_DOMAIN, aud: ACCESS_AUD });
