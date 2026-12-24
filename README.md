# choosy

SvelteKit app running on a Cloudflare Worker. Login is handled by Cloudflare Access, so the Worker only has to read who the user is.

## Setup

Install dependencies with `pnpm install`. Then add these two in the Cloudflare dashboard (your Worker → Settings → Variables and Secrets), with type **Secret**:

- `ACCESS_TEAM_DOMAIN`: your team domain, e.g. `yourteam.cloudflareaccess.com`
- `ACCESS_AUD`: the Application Audience (AUD) tag from the Access application

Local dev and builds don't need them. They're declared in `src/env.ts`.

To look the values up again:

- AUD tag: Zero Trust → Access controls → Applications → Configure → Additional settings.
- Team domain: your Zero Trust settings, or the URL of the Access login page.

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
