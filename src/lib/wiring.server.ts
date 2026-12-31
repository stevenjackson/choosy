// Chooses which adapter backs each port. Routes import from here, never from adapters.
import { env } from 'cloudflare:workers';
import { dev } from '$app/env';
import {
  ACCESS_AUD,
  ACCESS_TEAM_DOMAIN,
  GAME_CACHE_MINUTES,
  IDENTITY,
  SESSION_MINUTES
} from '$app/env/private';
import type { ChampionStore } from '#lib/ports/champions';
import type { GameCatalog } from '#lib/ports/games';
import type { GuessStore } from '#lib/ports/guesses';
import type { Identity } from '#lib/ports/identity';
import type { PeopleStore } from '#lib/ports/people';
import type { SessionStore } from '#lib/ports/sessions';
import type { VoteStore } from '#lib/ports/votes';
import { accessIdentity } from '#lib/adapters/access/identity';
import { d1ChampionStore } from '#lib/adapters/d1/champions';
import { d1FinaleStore } from '#lib/adapters/d1/finale';
import { aliasIdentity } from '#lib/adapters/alias/identity';
import { d1GameCatalog } from '#lib/adapters/d1/games';
import { d1GuessStore } from '#lib/adapters/d1/guesses';
import { d1PeopleStore } from '#lib/adapters/d1/people';
import { d1SessionStore } from '#lib/adapters/d1/sessions';
import { d1VoteStore } from '#lib/adapters/d1/votes';

// The public copy: no login, and nobody can edit games. See docs/DEMO.md.
export const demo = IDENTITY === 'alias';

export const gameCatalog = (): GameCatalog => d1GameCatalog(env.DB, GAME_CACHE_MINUTES * 60 * 1000);

// Always reads D1 skipping the cache. For the pages that list and edit games
export const freshGameCatalog = (): GameCatalog => d1GameCatalog(env.DB, 0);

export const peopleStore = (): PeopleStore => d1PeopleStore(env.DB);

export const sessionStore = (): SessionStore => d1SessionStore(env.DB, SESSION_MINUTES);

export const voteStore = (): VoteStore => d1VoteStore(env.DB);

export const guessStore = (): GuessStore => d1GuessStore(env.DB);

export const championStore = (): ChampionStore => d1ChampionStore(env.DB);

export const finaleStore = () => d1FinaleStore(env.DB);

// Pick identity adapter based on env
export const selectIdentity = (): Identity =>
  dev || demo
    ? aliasIdentity()
    : accessIdentity({ teamDomain: ACCESS_TEAM_DOMAIN, aud: ACCESS_AUD });
