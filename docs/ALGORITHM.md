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

- Should we rate complexity as how much each player has to keep track of, instead of using BoardGameGeek's number? Spirit Island is rated as more complex than Terraforming Mars, but can feel simpler to play.
- Does "4+ hours" really mean no limit, or should 4+ be a separate question (for example, "Is this a whole-evening game?")?
- When the latest answer is Just right and no other unvoted fit is in the same bucket, rule 1 leaves no games. What should the next card be? Rule 2 is one option, but it would break "Just right keeps only the same bucket".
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

**Aim for about 10 cards each.** After the 10th, the app suggests Leaders, but anyone can keep going. Yes, Nope and a direction each use up a card. Just right doesn't, because you stay on the same one.

Ten cards don't have to find one person's perfect game. They have to put the games that fit in a rough order for the group.

- **Your own answer always wins.** Tap Deeper and you get a deeper game. The group only affects how big the step is.
- **Before card 8, only dislikes carry over.** Sharing likes too early would push everyone toward the first Yes.
- **The penalty grows with evidence.** One tap is a hint. Several in the same direction are a real limit.
- **"Please no" removes the game** from everyone's cards.
- **Cards never say who influenced them.**

### Fact answers

Partly built. Only the latest playtime answer narrows the pool (rule 1). Rule 2 isn't built yet, so earlier answers don't narrow anything for now.

Player count and session time are the only hard limits. Answers about facts are softer, because the values behind them are guesses and people read them differently.

**1. The next card obeys your last tap.** If your latest vote is a playtime answer, only games in its direction can be the next card:

- **Shorter** keeps only lower time buckets.
- **Longer** keeps only higher time buckets.
- **Just right** keeps only the same bucket. It's a direction too, because it still says where the next game should sit.

Shorter and Longer are offered only when an unvoted game that fits the session lies that way, so there is always one to show. Just right is not offered as a direction, so see the open question below about what happens when no game shares the bucket.

**2. Otherwise, the lowest total miss wins.** A game misses an answer by the number of steps it is outside it. Playtime steps are the setup time options. After Shorter on a 1 hour game:

| Game           | Misses by |
| -------------- | --------- |
| 45 min or less | 0         |
| 1 hour         | 1         |
| 90 min         | 2         |
| 4+ hours       | 5         |

- Just right misses by the number of steps away, in either direction. It counts the same as Shorter or Longer per step, but it's penalised on both sides. Say the Just right answer is bucket 3 of 5. Buckets 2 and 4 miss by 1, buckets 1 and 5 miss by 2. So 2 and 4 are better fits than 1 and 5.
- Add up the misses across all your answers, then pick at random among the games with the lowest total.
- Rule 1 narrows the games first, then rule 2 picks among them.

**Example.** You tap Shorter on a 1 hour game and get a 45 min one. You tap Longer:

- Rule 1 leaves only games longer than 45 min. Of those, 1 hour games miss Shorter by the least, so you get one.
- You tap Nope. Your latest vote is no longer a direction, so only rule 2 applies. 45 min and 1 hour games each miss one answer by 1, so either can come next.

**What follows from this**

- Conflicting answers settle around a middle instead of leaving no games.
- There is always another card until you've voted on every game that fits the session. That's a safety net. People should normally stop at about 10.
- Votes must be read in order, because rule 1 depends on the latest one.

### Yes and Nope

Not built yet. These need `game_traits` to be useful. With only playtime, "games like this" just means "about this long".

- **Yes** moves similar games up, across all their facts. Compare each game to the person's closest Yes, not to an average. Someone who likes a 20 min game and a 3 hour game isn't asking for 90 min.
- **Nope** moves very similar games down a little. It's the weakest signal, because we don't know what the person disliked.
- **Fact answers** say the most, because they name the fact and the direction.

### Ranking

- Player count and time are hard limits.
- Rank every game that fits the session, including ones nobody has seen. After 10 cards each, the best game for the group may not have come up. Today Leaders shows only games with a Yes.
- Each person's scores are put on the same scale, so more votes don't mean more say.
- The result blends average fit with the least happy person's fit.
- People who haven't voted are left out, which treats them as fine with anything.
- If the group is split on something, Leaders should say so.

### Tuning cards and ranking

- All the numbers above are starting guesses.
- Test them by simulating groups that disagree, such as one person who wants light games and one who wants heavy.
- Compare no steering, soft steering and strict filtering.
- Check that 10 cards each is enough: give simulated people known tastes, then see how well the top five suits them.
- Measure how happy the least happy person is, and whether voting order changes the winner.
