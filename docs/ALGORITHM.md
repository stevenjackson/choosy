# Choosy algorithm: time and fit

How we decide whether a game fits a session, and how that estimate should improve. This file covers two things: time, which everything else depends on, and the card and ranking algorithm.

## Why this is hard

- Published min and max play times are often for the wrong player count. A game can be 45 minutes at 2 players and 90 at 4.
- Published times are optimistic for people who haven't played before, and most game companies' minimums assume everyone has played it several times.
- Our data is one min and one max per game, from the BG Stats export. Nothing per player count yet.

So we keep the model simple now, and make it easy to correct later.

## Now

**Estimate.** A game's play time is halfway between its published min and max:

`estimate = (minMinutes + maxMinutes) / 2`

Anything between min and max is a fair guess. The midpoint is the default, so it's one constant to change.

**Fit.** A game fits a session when:

- the player count is within `minPlayers` to `maxPlayers`, and
- `estimate ≤ time we have`.

The top time option, 4+ hours, has no upper limit.

**Fit is a hard limit.** Games that don't fit fade from the setup shelf and never reach a card.

**Not yet applied:** the first-play fudge below, because the setup screen has no group yet.

## Next: when the group knows the game

When nobody in the group has played a game, its real time is probably longer, and teaching adds time too. The plan:

- Multiply the estimate by **1.25** when nobody in the session knows the game. Start with that number and tune it.
- Keep the setup count as it is for now. The fudge applies once people are in a session.
- Teaching time already appears in DESIGN.md ("if nobody knows a game, its teaching time must also fit").

## Later: per-player time

Per-player time is the right direction, but a single "minutes per player" number is wrong for fixed-length games. Pandemic takes about 45 minutes at any player count, so dividing by players would make 4-player games look quicker.

The model that covers both is:

`minutes(n) = fixed + perPlayer × n`

- Pandemic: fixed 45, perPlayer 0.
- A turn-based game: fixed 10, perPlayer 15.

Fit then becomes `minutes(players) ≤ time we have`, with the first-play fudge on top.

**Where the two numbers come from, in order:**

1. **Our own estimates**, in `game_traits` (`fixed_minutes`, `minutes_per_player`). These are ours, so a re-import never overwrites them.
2. **BGG data**, only if their terms allow it (DESIGN.md flags this as open).
3. **Recorded sessions.** Each session already records start, end and the chosen game, so real durations can fit both numbers over time.

Until we have per-count data, the single estimate is good enough.

## Corrections

- Games with bad data get fixed in `game_traits`, not in the import. Example: The Magical World of Disney Trivia has 0 minutes in the export.
- A game with 0 minutes fits every time option, so it has to be corrected or excluded before it reaches the shelf.

## Tuning

Two numbers decide most of the fit behaviour: the position between min and max (currently 0.5) and the first-play multiplier (currently 1.25). Counts depend on both. For 4 players and 60 minutes:

| Rule                      | Games |
| ------------------------- | ----- |
| Shortest (min) only       | 112   |
| Midpoint (current)        | 98    |
| Longest (max) only        | 94    |
| Midpoint × 1.25 (planned) | 80    |

Tune against real sessions once we have them, not against guesses. ARCHITECTURE.md's simulation plan applies here too: check that fit doesn't quietly hide games people would like.

## Open questions

- Does "4+ hours" really mean no limit, or should 4+ be a separate question (for example, "Is this a whole-evening game?")?
- Should the first-play multiplier apply per game or per person? Someone who knows a game shouldn't be penalised because someone else doesn't.
- How should solo games fit groups? Right now a 1-player-only game never appears for a group of 2 or more, and that's correct for the setup, but worth confirming.

## Cards and ranking

Two pure functions in `core`:

- `nextCard(person, votes, games, session)` returns a game, its three facts and the "why" line.
- `rankGames(votes, games, session)` returns the leaders.

Two pure functions in `core`:

- `nextCard(person, votes, games, session)` returns a game, its three facts and the "why" line.
- `rankGames(votes, games, session)` returns the leaders.

### Picking cards

Other people's votes steer your cards but don't filter them. If they did, whoever voted first would decide what everyone else gets to see.

| Your cards | Chosen by                                                               |
| ---------- | ----------------------------------------------------------------------- |
| 1 to 3     | You only. Varied games, to learn quickly.                               |
| 4 to 7     | Your fit, minus a penalty for games someone else would probably dislike |
| 8 onward   | Mostly top group games you haven't reacted to                           |

- **Your own answer always wins.** Tap Deeper and you get a deeper game. The group only affects how big the step is.
- **Before card 8, only dislikes carry over.** Sharing likes too early would push everyone toward the first Yes.
- **The penalty grows with evidence.** One tap is a hint. Several in the same direction are a real limit.
- **"Please no" removes the game** from everyone's cards.
- **Cards never say who influenced them.**

### Ranking

- Player count and time are hard limits.
- Each person's scores are put on the same scale, so more votes don't mean more say.
- The result blends average fit with the least happy person's fit.
- People who haven't voted are left out, which treats them as fine with anything.
- If the group is split on something, Leaders should say so.

### Tuning cards and ranking

- All the numbers above are starting guesses.
- Test them by simulating groups that disagree, such as one person who wants light games and one who wants heavy.
- Compare no steering, soft steering and strict filtering.
- Measure how happy the least happy person is, and whether voting order changes the winner.
