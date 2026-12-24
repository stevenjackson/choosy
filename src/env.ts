import { defineEnvVars } from '@sveltejs/kit/env';

// Cloudflare Access settings. The app refuses to start if either is missing.
const required = (name: string) => (value: string | undefined) => {
  if (!value) throw new Error(`${name} must be set`);
  return value;
};

export const variables = defineEnvVars({
  ACCESS_TEAM_DOMAIN: { schema: required('ACCESS_TEAM_DOMAIN') },
  ACCESS_AUD: { schema: required('ACCESS_AUD') }
});
