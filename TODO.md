## Sharing

Build a demo version of choosy with session access

## Next up

- hunch pick "next envelope" is too big. mockup looks like a link (whole bottom is clickable). But we want the buttons if it's last for "more hunches".

- knife phase renders Knife component

- finish winner page with re-roll
- re-roll is the same as choose for me
- what does "we're going to play this" do?
  - stores the session chosen_game_id, chosen_at
  - So if / and session choosen go to /winner and see the chosen winner
  - Chosen winner page has a link to leaders
  - leaders shows champions then top vote getters
  - chosen on top with clear crown/pick whatever
  - Button next to game name - Play this instead
  - Changes the session chosen game
- Finish champions battle
- After trapdoors we have a winner - should end up on the winner page
- But what if I really want to look at one of the other games, have I forgotten somehow?
  - Idea after choosing we show you the winner page again with a link to contenders?
  - And then contenders page has play this instead?
- Tying during face off - just go to contenders page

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

- **Making knife rounds settle more often.** Try contenders as the tiebreak first, since people will probably bend over three deals. If real finales tie too much:
  - First choice: on the last deal, the game with the most ropes after the cut wins. Equal ropes still go to contenders. This mostly helps five or more players.
  - If four players tie too often, use most ropes on every deal. The catch is that games with little support fall right away.
  - Not more knives: they can cut every rope, and then nothing falls. In a rough simulation that made three players tie more often.
- **WebSockets or Durable Objects.** Regular refreshes are enough.
- **Our own domain.** `workers.dev` is enough. Moving later means everyone reinstalls the app, but data stays.
- **Several sessions at once.** The `sessions` table leaves room for it.
