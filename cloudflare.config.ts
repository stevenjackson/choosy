// Worker settings read by the Cloudflare Vite plugin at build time.
// Access values are secrets set on the Worker, so they stay out of the repo.

// The real id is only set when deploying (see .env.example). Local dev uses this fake one.
const databaseId = process.env.CHOOSY_D1_ID ?? '00000000-0000-4000-8000-000000000000';

// The same code deploys as two Workers that share nothing. See docs/DEMO.md.
// Only the exact word 'demo' gives the public copy, so a missing or misspelled value keeps the login.
const demo = process.env.CHOOSY_COPY === 'demo';
const name = demo ? 'choosy-demo' : 'choosy';

export default {
  worker: {
    name,
    compatibilityDate: '2026-12-17',
    env: {
      IDENTITY: { type: 'text', value: demo ? 'alias' : 'access' },
      // Nobody can edit games in the demo, so it never needs to read them again.
      GAME_CACHE_MINUTES: { type: 'text', value: demo ? 'Infinity' : '10' },
      // The demo is for one group at a time, so a session ends after 15 minutes.
      SESSION_MINUTES: { type: 'text', value: demo ? '15' : '180' },
      ...(!demo && {
        ACCESS_TEAM_DOMAIN: { type: 'secret' },
        ACCESS_AUD: { type: 'secret' }
      }),
      DB: { type: 'd1', name, id: databaseId }
    }
  }
};
