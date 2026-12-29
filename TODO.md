## Sharing

Build a demo version of choosy with session access

## Next up

- hunch pick "next envelope" is too big. mockup looks like a link (whole bottom is clickable). But we want the buttons if it's last for "more hunches".

- finish winner page with re-roll
- re-roll is the same as choose for me
- what does "we're going to play this" do?
- Is there still a reason to keep the leaders page?
- Finish champions battle

https://claude.ai/artifact/5cYTAouFLgtVLcnXp7mvux#artboard-4551f0a3dea8

## Build order

1. Labels for next bucket [Under 1 hour, 1 hour +] rather than shorter/longer. But might not work for meaner/nicer.
2. Some place to see and x'out your preferences/votes
3. **Build the core.** Algorithm, tests and simulations, using our real games.
4. **Leaders and sessions.** Ranking, direct votes, ending and restarting.
5. **Demo copy.** Its own Worker and database, sample games, nightly wipe.
6. **Photos.** Uploads and a richer "How it plays".
7. include setup time in estimate
8. party game yes/no
9. Tags on the game with abiltity to say "yes more, or no"

## Not doing now

- **WebSockets or Durable Objects.** Regular refreshes are enough.
- **Our own domain.** `workers.dev` is enough. Moving later means everyone reinstalls the app, but data stays.
- **Several sessions at once.** The `sessions` table leaves room for it.
