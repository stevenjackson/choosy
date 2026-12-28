# Choosy algorithm: time and fit

How we decide whether a game fits a session, and which game to show next. This file covers two things: time, which everything else depends on, and the card and ranking algorithm.

## Why this is hard

- Published min and max play times are often for the wrong player count. A game can be 45 minutes at 2 players and 90 at 4.
- Published times are optimistic for people who haven't played before, and most game companies' minimums assume everyone has played it several times.
- The BG Stats export gives one min and one max per game, with nothing per player count.

So the model stays simple and easy to correct.

## Estimate

A game's time depends on the player count:

`minutes(n) = fixed + perPlayer × n`

- Pandemic: fixed 45, perPlayer 0. It takes about 45 minutes at any player count, so a single "minutes per player" number would make 4-player games look quicker.
- A turn-based game: fixed 10, perPlayer 15.

**Where the two numbers come from, in order:**

1. **Our own estimates**, in `game_traits` (`fixed_minutes`, `minutes_per_player`). These are ours, so a re-import never overwrites them.
2. **BGG data**, only if their terms allow it (DESIGN.md flags this as open).
3. **Recorded sessions.** Each session records start, end and the chosen game, so real durations can fit both numbers over time.

**Without those numbers,** the estimate is halfway between the published min and max:

`estimate = (minMinutes + maxMinutes) / 2`

Anything between min and max is a fair guess. The midpoint is the default, so it's one constant to change.

**When nobody in the session knows the game,** multiply the estimate by **1.25**, because a first play usually takes longer. Teaching time must fit too (see DESIGN.md). The setup screen has no group, so its count leaves this out.

## Fit

A game fits a session when:

- the player count is within `minPlayers` to `maxPlayers`, and
- `estimate ≤ time we have`.

The top time option, 4+ hours, has no upper limit.

**Fit is a hard limit.** Games that don't fit fade from the setup shelf and never reach a card.

## Corrections

- Games with bad data get fixed in `game_traits`, not in the import. Example: The Magical World of Disney Trivia has 0 minutes in the export.
- A game with 0 minutes fits every time option, so it has to be corrected or excluded before it reaches the shelf.

## Tuning

Two numbers decide most of the fit behaviour: the position between min and max (0.5) and the first-play multiplier (1.25). Counts depend on both. For 4 players and 60 minutes:

| Rule                | Games |
| ------------------- | ----- |
| Shortest (min) only | 112   |
| Midpoint            | 98    |
| Longest (max) only  | 94    |
| Midpoint × 1.25     | 80    |

Tune against real sessions, not against guesses. ARCHITECTURE.md's simulation plan applies here too: check that fit doesn't quietly hide games people would like.

## Open questions

- Should we rate complexity as how much each player has to keep track of, instead of using BoardGameGeek's number? Spirit Island is rated as more complex than Terraforming Mars, but can feel simpler to play.
- Does "4+ hours" really mean no limit, or should 4+ be a separate question (for example, "Is this a whole-evening game?")?
- Should the first-play multiplier apply per game or per person? Someone who knows a game shouldn't be penalised because someone else doesn't.
- How should solo games fit groups? A 1-player-only game never appears for a group of 2 or more, and that's correct for the setup, but worth confirming.

## Cards and ranking

Two pure functions in `core`:

- `nextCard(person, votes, games, session)` returns a game, its three facts and the "why" line.
- `rankGames(votes, games, session)` returns the leaders.

### Picking cards

Other people's votes steer your cards but don't filter them. If they did, whoever voted first would decide what everyone else gets to see.

What picks your next card depends on how much you've voted and how much other people have:

| Your cards | Others' votes                         | Chosen by                                                         |
| ---------- | ------------------------------------- | ----------------------------------------------------------------- |
| 1 to 3     | Ignored                               | You only. Varied games, to learn quickly.                         |
| 4 onward   | None yet                              | Your fit                                                          |
| 4 onward   | Some                                  | Your fit, minus a penalty for games others would probably dislike |
| 8 onward   | Someone else has used 3 or more cards | Mostly top group games you haven't reacted to                     |

If more than one row applies, use the lowest one. See [Other people's votes](#other-peoples-votes).

**Aim for about 10 cards each.** After the 10th, the app suggests Leaders, but anyone can keep going. Yes, Nope and a direction each use up a card. Just right doesn't, because you stay on the same one.

Ten cards don't have to find one person's perfect game. They have to put the games that fit in a rough order for the group.

- **Your own answer always wins.** Tap Deeper and you get a deeper game. The group only affects how big the step is.
- **"Please no" removes the game** from everyone's cards, including the first 3.
- **Cards never say who influenced them.**

### Other people's votes

**When.** Your first 3 cards ignore everyone else, so we learn what you like before the group affects what you see. From card 4, we use whatever votes exist each time we pick a card. Nobody waits for anyone.

**How.** Other people's answers add to the total miss (rule 2 below), at half weight:

`total = your miss + 0.5 × average miss of the others who have voted`

- **Your last tap still comes first.** Others' votes never change rule 1.
- **Half weight is for cards only.** In the ranking, everyone counts equally.
- **It's an average,** so a big group doesn't drown you out.
- **The penalty grows with evidence.** One tap is a hint. Several in the same direction are a real limit.
- **Only dislikes carry over** until you reach the top group games. Sharing likes too early would push everyone toward the first Yes.

**If you vote first,** there is nothing to add, so your cards follow your own fit, even past card 8. When others vote later, Leaders updates. If you've already finished, the app offers a few catch-up cards: top group games you haven't reacted to. They're optional.

**If you disagree,** cards don't settle it. Say you want Work together and someone else wants Free-for-all:

- You keep getting mostly Work together games. Their answer counts equally against all of those, so it doesn't change their order. Their other answers, like playtime, do.
- Once you reach the top group games, one card is the best Free-for-all game for your other answers. A Yes means your preference is soft. A Nope suggests the split is real.
- If the split remains, Leaders says so and shows the best game from each side. The group decides.

### Fact answers

Player count and session time are the only hard limits. Answers about facts are softer, because the values behind them are guesses and people read them differently. They put games in order and never remove any.

Every answer gives every game a **miss**, counted in steps. 0 means the game does what the answer asked. All facts use the same unit, so their misses can be added up. No fact outranks another.

**Scales** have an order, like playtime. A game misses by the number of steps it is outside the answer. Playtime steps are the setup time options. After Shorter on a 1 hour game:

| Game           | Misses by |
| -------------- | --------- |
| 45 min or less | 0         |
| 1 hour         | 1         |
| 90 min         | 2         |
| 4+ hours       | 5         |

Just right misses by the number of steps away, in either direction. Say the Just right answer is bucket 3 of 5. Buckets 2 and 4 miss by 1, buckets 1 and 5 miss by 2. So 2 and 4 are better fits than 1 and 5.

**Choices** have no order, like team mode. A game either matches or it doesn't. After Work together:

| Game                     | Misses by |
| ------------------------ | --------- |
| Work together            | 0         |
| In teams or Free-for-all | 2         |

- **A different choice misses by 2,** so the wrong team mode counts as much as being 2 time steps off. This is a starting guess, hardcoded for now. Later it could be set per fact, because some choices matter more than others.
- **A game with no value set uses the fact's default,** set in `TRAITS`, and is scored like any other game. The default is only for scoring: cards don't show it, and the edit form stays blank.
- **Just right** means the value of the game it was tapped on.

**1. Your last tap comes first.** If your latest vote is a fact answer, the games that miss it by the least come first:

- **Shorter** prefers lower time buckets.
- **Longer** prefers higher time buckets.
- **Just right** prefers the same bucket, then the nearest either way.
- **A choice** prefers games with that value, then the rest.

Shorter and Longer are offered whenever any game that fits the session lies that way, even if you've voted on all of those. The answer still says what you like. When no unvoted game is left in that direction, the next card is the nearest miss.

**2. Then the lowest total miss wins.** Among games that rule 1 ranks equally, add up the misses across all your answers, for every fact. From card 4, add other people's misses at half weight. The lowest total comes first. Pick at random among games that tie on both rules.

**Example.** You tap Shorter on a 1 hour game and get a 45 min one. You tap Longer:

- Rule 1 puts every game longer than 45 min first. Of those, 1 hour games miss Shorter by the least, so you get one.
- You tap Nope. Your latest vote is no longer a fact answer, so only rule 2 applies. 45 min and 1 hour games each miss one answer by 1, so either can come next.

**Example with two facts.** You tap Shorter on a 1 hour game, then Work together on the next card:

| Game                    | Latest miss | Total miss |
| ----------------------- | ----------- | ---------- |
| 45 min, Work together   | 0           | 0          |
| 1 hour, Work together   | 0           | 1          |
| 4+ hours, Work together | 0           | 5          |
| 45 min, Free-for-all    | 2           | 2          |

- The table is in the order the games come up. Rule 1 puts every Work together game first, even the 4+ hours one, because your own answer wins.
- You tap Nope. Now only the total counts, so the 4+ hours game drops to last.

**What follows from this**

- Repeated answers add up. Three taps on Shorter outweigh one on Work together.
- Conflicting answers settle around a middle instead of leaving no games.
- There is always another card until you've voted on every game that fits the session. That's a safety net. People should normally stop at about 10.
- Votes must be read in order, because rule 1 depends on the latest one.

### Yes and Nope

- **Yes** moves similar games up, across all their facts. Compare each game to the person's closest Yes, not to an average. Someone who likes a 20 min game and a 3 hour game isn't asking for 90 min.
- **Nope** moves very similar games down a little. It's the weakest signal, because we don't know what the person disliked.
- **Fact answers** say the most, because they name the fact and the direction.

### Ranking

- Player count and time are hard limits.
- Rank every game that fits the session, including ones nobody has seen. After 10 cards each, the best game for the group may not have come up.
- Each person's scores are put on the same scale, so more votes don't mean more say.
- The result blends average fit with the least happy person's fit.
- People who haven't voted are left out, which treats them as fine with anything.
- If the group is split on something, Leaders says so and shows the best game from each side.

### Tuning cards and ranking

- All the numbers above are starting guesses.
- Test them by simulating groups that disagree, such as one person who wants light games and one who wants heavy.
- Compare no steering, soft steering and strict filtering.
- Check that 10 cards each is enough: give simulated people known tastes, then see how well the top five suits them.
- Measure how happy the least happy person is, and whether voting order changes the winner.
