// Worker settings read by the Cloudflare Vite plugin at build time.
// Access values are secrets set on the Worker, so they stay out of the repo.
export default {
  worker: {
    name: 'choosy',
    compatibilityDate: '2026-12-17',
    env: {
      ACCESS_TEAM_DOMAIN: { type: 'secret' },
      ACCESS_AUD: { type: 'secret' }
    }
  }
};
