## Sharing

Build a demo version of choosy with session access

## Next up

hunch pick "next envelope" is too big.  mockup looks like a link.  But we want the buttons if it's last for "more hunches".

## Build order

1. Labels for next bucket [Under 1 hour, 1 hour +] rather than shorter/longer. But might not work for meaner/nicer.
2. Some place to see and x'out your preferences/votes
3. **Build the core.** Algorithm, tests and simulations, using our real games.
4. **Leaders and sessions.** Ranking, direct votes, ending and restarting.
5. **Demo copy.** Its own Worker and database, sample games, nightly wipe.
6. **Photos.** Uploads and a richer "How it plays".
7. setup time
8. party game yes/no
9. Tags on the game with abiltity to say "yes more, or no"

## Not doing now

- **WebSockets or Durable Objects.** Regular refreshes are enough.
- **Our own domain.** `workers.dev` is enough. Moving later means everyone reinstalls the app, but data stays.
- **Several sessions at once.** The `sessions` table leaves room for it.
