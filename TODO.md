## Sharing

Build a demo version of choosy with session access

## Next up

- fix max height anywhere we can
  - every screen should fit without scrolling at 375×647 (iPhone SE, installed), and stop growing at 932px
  - each screen picks what gives up the space
  - Scout: Yes and Nope are cut off on small phones now that the shelf is there. Card art can shrink (`.art` min-height, 220px)

- move intermission up so the deal button stays at the same height that use rope does

- advanced options on new
  - no dice rolling
  - short setup

- try to work in the "table is leaning view" https://claude.ai/artifact/GbbF18gUF53iceaXuJzDGp#page-dcb81aee8d83
    - Maybe in insights, maybe some thing else
    - Do we have room for it?  Do we want to sway voting this way?

## Build order

1. Labels for next bucket [Under 1 hour, 1 hour +] rather than shorter/longer. But might not work for meaner/nicer.
2. Some place to see and x'out your preferences/votes
4. **Photos.** Uploads and a richer "How it plays".
5. include setup time in estimate
6. party game yes/no
7. Tags on the game with abiltity to say "yes more, or no"

## Not doing now

- **Making knife rounds settle more often.** Try contenders as the tiebreak first, since people will probably bend over three deals. If real finales tie too much:
  - First choice: on the last deal, the game with the most ropes after the cut wins. Equal ropes still go to contenders. This mostly helps five or more players.
  - If four players tie too often, use most ropes on every deal. The catch is that games with little support fall right away.
  - Not more knives: they can cut every rope, and then nothing falls. In a rough simulation that made three players tie more often.
- **WebSockets or Durable Objects.** Regular refreshes are enough.
- **Our own domain.** `workers.dev` is enough. Moving later means everyone reinstalls the app, but data stays.
- **Several sessions at once.** The `sessions` table leaves room for it.
