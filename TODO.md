## Sharing

Build a demo version of choosy with session access

## Next up

- hunch pick "next envelope" is too big. mockup looks like a link (whole bottom is clickable). But we want the buttons if it's last for "more hunches".

- what does "we're going to play this" do?
  - stores the session chosen_game_id, chosen_at
  - So if / and session choosen go to /winner and see the chosen winner
- Chosen winner page has a link to leaders
- leaders shows:
  - current winner
  - champions ordered by reverse elimination order (finale)
  - votes desc (out of what's left)
  - winner on top with clear crown/pick whatever (if exists)
  - if no winner (still in finale) make remaining games more prominent
  - https://claude.ai/artifact/5cYTAouFLgtVLcnXp7mvux#artboard-291d48830a72
  - champions tagged (Jun's champion) or whatever
  - then votes received
  -
  - Button next to each game - Play this
    - Obviously "selected" for the current winner, not actually clickable
    - Changes the session chosen game, redirect to winner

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

- **Making knife rounds settle more often.** Try contenders as the tiebreak first, since people will probably bend over three deals. If real finales tie too much:
  - First choice: on the last deal, the game with the most ropes after the cut wins. Equal ropes still go to contenders. This mostly helps five or more players.
  - If four players tie too often, use most ropes on every deal. The catch is that games with little support fall right away.
  - Not more knives: they can cut every rope, and then nothing falls. In a rough simulation that made three players tie more often.
- **WebSockets or Durable Objects.** Regular refreshes are enough.
- **Our own domain.** `workers.dev` is enough. Moving later means everyone reinstalls the app, but data stays.
- **Several sessions at once.** The `sessions` table leaves room for it.
