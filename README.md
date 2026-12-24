# choosy

SvelteKit app running on a Cloudflare Worker. Login is handled by Cloudflare Access, so the Worker only has to read who the user is.

## Setup

Install dependencies with `pnpm install`.

### auth

Add to Cloudflare dashboard (your Worker → Settings → Variables and Secrets), with type **Secret**:

- `ACCESS_TEAM_DOMAIN`: your team domain, e.g. `yourteam.cloudflareaccess.com`
- `ACCESS_AUD`: the Application Audience (AUD) tag from the Access application

To look the values up again:

- AUD tag: Zero Trust → Access controls → Applications → Configure → Additional settings.
- Team domain: your Zero Trust settings, or the URL of the Access login page.

### database

```
cf d1 create --name choosy
```

## Developing

```sh
pnpm dev
```

## Checks

```sh
pnpm check   # types
pnpm lint
pnpm test:unit
pnpm build
```

The access verifier (`src/lib/server/access.ts`) has unit tests in `src/lib/server/access.test.ts`.

See `docs/ARCHITECTURE.md` for the design.
