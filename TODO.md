1. SvelteKit page behind Access, on two phones, showing your name. I can scaffold the code here. You'd need a Cloudflare account, plus the Access and Google login setup in their dashboard.

## Sharing

Build a demo version of choosy with session access

## Build order

1. **Prove login and install.** A one-page SvelteKit app behind Access, installed on two phones, showing your name. A `workers.dev` address is enough. Include the alias adapter for local development.
2. **Get the games in.** Import script, then the rating screen.
3. **Build the core.** Algorithm, tests and simulations, using our real games.
4. **Cards.** Setup and card screens, with votes saved to D1.
5. **Leaders and sessions.** Ranking, direct votes, ending and restarting.
6. **Demo copy.** Its own Worker and database, sample games, nightly wipe.
7. **Photos.** Uploads and a richer "How it plays".

## Not doing now

- **WebSockets or Durable Objects.** Regular refreshes are enough.
- **Our own domain.** `workers.dev` is enough. Moving later means everyone reinstalls the app, but data stays.
- **Several sessions at once.** The `sessions` table leaves room for it.

## Open questions

- Can anyone end a session or start a new one, or only the person who started it?
- Is 12 hours the right cutoff for an old session?
- Do BoardGameGeek's terms allow the import we want?
- Can anyone rate and edit games, or only some people?
