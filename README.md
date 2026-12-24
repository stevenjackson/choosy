# choosy

SvelteKit app running on a Cloudflare Worker. Login is handled by Cloudflare Access, so the Worker only has to read who the user is.

## Setup

Install dependencies with `pnpm install`. Then set these two variables in `cloudflare.config.ts` (under `worker.env`), replacing the `REPLACE-ME` placeholders:

- `ACCESS_TEAM_DOMAIN`: your team domain, e.g. `yourteam.cloudflareaccess.com`
- `ACCESS_AUD`: the Application Audience (AUD) tag from the Access application

The app won't start without them. They're declared in `src/env.ts`.

## Developing

```sh
pnpm dev
```

Local dev doesn't go through Access, so the home page shows the signed-out message. The signed-in view only appears behind a deployed Access application.

## Checks

```sh
pnpm check   # types
pnpm lint
pnpm test:unit
pnpm build
```

The access verifier (`src/lib/server/access.ts`) has unit tests in `src/lib/server/access.test.ts`.

See `docs/ARCHITECTURE.md` for the design.
