## Sharing

Build a demo version of choosy with session access

## Next up
see algorithm.md
  1. recommend.ts: function for how many steps a game misses a playtime answer by, with tests
  2. votes.ts adapter: return votes in order
  3. recommend.ts: replace the strict filter with the two rules
  4. pick/[game]/+page.server.ts: switch back to unvotedFits

## Build order

1. Labels for next bucket [Under 1 hour, 1 hour +] rather than shorter/longer. But might not work for meaner/nicer.
2. Some place to see and x'out your preferences/votes
3. **Build the core.** Algorithm, tests and simulations, using our real games.
5. **Leaders and sessions.** Ranking, direct votes, ending and restarting.
6. **Demo copy.** Its own Worker and database, sample games, nightly wipe.
7. **Photos.** Uploads and a richer "How it plays".

## Not doing now

- **WebSockets or Durable Objects.** Regular refreshes are enough.
- **Our own domain.** `workers.dev` is enough. Moving later means everyone reinstalls the app, but data stays.
- **Several sessions at once.** The `sessions` table leaves room for it.
