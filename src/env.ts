import { defineEnvVars } from '@sveltejs/kit/env';

// Cloudflare Access settings. Optional so local dev and builds run without them.
// If they're missing on a deploy, Access tokens fail to verify.
const optional = (value: string | undefined) => value ?? '';

// Minutes to keep the game list. 0 always reads the database, and Infinity never reads it twice.
const cacheMinutes = (value: string | undefined): number => {
  const minutes = value?.trim() ? Number(value) : NaN;
  return minutes >= 0 ? minutes : 10;
};

// Minutes a session stays current after it starts. Unset or not a positive number means 3 hours.
const sessionMinutes = (value: string | undefined): number => {
  const minutes = value?.trim() ? Number(value) : NaN;
  return minutes > 0 ? minutes : 180;
};

export const variables = defineEnvVars({
  ACCESS_TEAM_DOMAIN: { schema: optional },
  ACCESS_AUD: { schema: optional },
  // 'alias' lets anyone in under a made-up name. Anything else, or nothing, means Cloudflare Access.
  IDENTITY: { schema: optional },
  GAME_CACHE_MINUTES: { schema: cacheMinutes },
  SESSION_MINUTES: { schema: sessionMinutes }
});
