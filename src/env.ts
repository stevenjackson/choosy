import { defineEnvVars } from '@sveltejs/kit/env';

// Cloudflare Access settings. Optional so local dev and builds run without them.
// If they're missing on a deploy, Access tokens fail to verify.
const optional = (value: string | undefined) => value ?? '';

export const variables = defineEnvVars({
  ACCESS_TEAM_DOMAIN: { schema: optional },
  ACCESS_AUD: { schema: optional }
});
