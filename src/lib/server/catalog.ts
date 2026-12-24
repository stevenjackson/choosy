import { env } from 'cloudflare:workers';
import type { GameCatalog } from '#lib/ports/games';
import { d1GameCatalog } from '#lib/adapters/d1/games';

// Routes get the catalog from here, so they never depend on the D1 adapter directly.
export const gameCatalog = (): GameCatalog => d1GameCatalog(env.DB);
