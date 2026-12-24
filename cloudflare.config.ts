// Worker settings read by the Cloudflare Vite plugin at build time.
// Access values are secrets set on the Worker, so they stay out of the repo.

// The real id is only set when deploying (see .env.example). Local dev uses this fake one.
const databaseId = process.env.CHOOSY_D1_ID ?? '00000000-0000-4000-8000-000000000000';

export default {
  worker: {
    name: 'choosy',
    compatibilityDate: '2026-12-17',
    env: {
      ACCESS_TEAM_DOMAIN: { type: 'secret' },
      ACCESS_AUD: { type: 'secret' },
      DB: { type: 'd1', name: 'choosy', id: databaseId }
    }
  }
};
