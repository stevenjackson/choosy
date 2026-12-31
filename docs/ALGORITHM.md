# Choosy algorithm: time, fit and rounds

How we decide whether a game fits a session, which game to show next, and how the group gets to a winner. The rounds themselves are described in [DESIGN.md](DESIGN.md#phases).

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

## Fitting the session

A game fits a session when:

- the player count is within `minPlayers` to `maxPlayers`, and
- `estimate ≤ time we have`.

The top time option, 4+ hours, has no upper limit.

**Fit is a hard limit.** Games that don't fit fade from the setup shelf and never reach a card.

## Time left for next courses

The winner uses its time first. The rest of the evening can hold more games:

`left = time we have − estimate(winner)`

A next course fits when `setup + estimate ≤ left`. Each one we add takes its setup and estimate off what's left.

- **Order:** the finale's dropped games, last to fall first, then the group's fit list. For one voter, use their own fit list.
- **Up to three courses.** From the fit list, skip games from the same family as one already on the menu, so it isn't three kinds of Pandemic.
- **Never offer** a finale or king of the hill winner that was re-rolled, unless they went back to it.
- **The trapdoor label** uses the same check. If no other game fits after this one, it says "Takes the whole evening". Otherwise it says "Leaves room for more".
- **4+ hours counts as 4 hours here,** because "no limit" has nothing to subtract from.

## Corrections

- Games with bad data get fixed in `game_traits`, not in the import. Example: The Magical World of Disney Trivia has 0 minutes in the export.
- A game with 0 minutes fits every time option, so it has to be corrected or excluded before it reaches the shelf.

## Tuning time

Two numbers decide most of the fit behaviour: the position between min and max (0.5) and the first-play multiplier (1.25). Counts depend on both. For 4 players and 60 minutes:

| Rule                | Games |
| ------------------- | ----- |
| Shortest (min) only | 112   |
| Midpoint            | 98    |
| Longest (max) only  | 94    |
| Midpoint × 1.25     | 80    |

Tune against real sessions, not against guesses. ARCHITECTURE.md's simulation plan applies here too: check that fit doesn't quietly hide games people would like.

## Open questions about time

- Should we rate complexity as how much each player has to keep track of, instead of using BoardGameGeek's number? Spirit Island is rated as more complex than Terraforming Mars, but can feel simpler to play.
- Does "4+ hours" really mean no limit, or should 4+ be a separate question (for example, "Is this a whole-evening game?")?
- Should the first-play multiplier apply per game or per person? Someone who knows a game shouldn't be penalised because someone else doesn't.
- How should solo games fit groups? A 1-player-only game never appears for a group of 2 or more, and that's correct for the setup, but worth confirming.

## Rounds

| Round            | Uses                        | Picks                                               |
| ---------------- | --------------------------- | --------------------------------------------------- |
| Scout            | Your votes only             | The next card, to learn what you like               |
| Hunch            | Your votes only             | One sure Yes, then two games that teach it the most |
| Champion         | Your votes, then everyone's | Three games to choose from                          |
| Finale           | Everyone's votes            | The wildcard, and who goes on the trapdoor          |
| King of the hill | The one voter's votes       | Five games, weakest match first                     |
| Winner           | Everyone's votes            | The next game down the fit list                     |

**Other people never affect your Scout or Hunch.** Otherwise whoever voted first would decide what everyone else gets to see. Their tastes come in at Champion. Nobody waits for anyone before the finale.

## Fit

Two scores do most of the work.

**Your fit** is how likely a game is to be what you want, given all your votes. Each vote multiplies a game's score by how well that game explains the vote:

- **Fact answer:** half for every step the game misses it by.
- **Yes:** higher the more alike the game is to the one you said Yes to.
- **Nope:** the reverse. No single vote rules a game out.

Player count isn't a vote, but it counts too: a game's score halves for each player the session is short of its recommended minimum.

**Group fit** combines everyone's:

1. Divide each person's scores by their own best score, so more votes don't mean more say.
2. Blend the average with the least happy person's score: `0.7 × average + 0.3 × lowest`.

- People who haven't voted are left out, which treats them as fine with anything.
- **The fit list** is every game that fits the session, best group fit first. It includes games nobody has seen. For one voter it's their own fit.

**Games left** is how many equally likely games would leave us this unsure. It starts at every game that fits the session and falls as we learn. It's the number on the screens between rounds. It never goes back up on screen, even if a surprising vote makes us less sure.

## Scout

Each card is the best unvoted game by the rules below. Avoid games from the same family as one already shown.

Stop after 3 cards if games left are a third of the games that fit the session or fewer, and after 5 cards regardless. Yes, Nope and a direction each use up a card. Just right doesn't, because you stay on the same one.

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

Being short of players counts here too. Each player the session is short of a game's recommended minimum adds 1 to the miss, so player count can outweigh your last tap.

**2. Then the game we'd learn the most from.** Among games that rule 1 ranks equally, pick the [most informative](#hunch) one: the lowest expected games left after a Yes or a Nope. This uses your fit, so every vote counts, including Yes and Nope. Pick at random among games that tie.

**The first card is random,** among games that suit the player count.

**Example.** You tap Shorter on a 1 hour game and get a 45 min one. You tap Longer:

- Rule 1 keeps every game longer than 45 min. Rule 2 picks among those.
- You tap Nope. Your latest vote is no longer a fact answer, so rule 2 picks from every unvoted game that suits the player count. Shorter and Longer still count, through your fit.

**Example with two facts.** You tap Shorter on a 1 hour game, then Work together on the next card:

| Game                    | Latest miss |
| ----------------------- | ----------- |
| 45 min, Work together   | 0           |
| 1 hour, Work together   | 0           |
| 4+ hours, Work together | 0           |
| 45 min, Free-for-all    | 2           |

- Rule 1 keeps all three Work together games, even the 4+ hours one, because your own answer wins. Rule 2 picks among them.

**Why not show your best fit?** We'd learn little from games we already expect you to like. In simulations of 5 cards answered only Yes or Nope, on 122 games, best fit left about 82 games and most informative left about 69.

**What follows from this**

- Repeated answers add up in your fit. Three taps on Shorter outweigh one on Work together.
- Conflicting answers settle around a middle instead of leaving no games.
- There is always another card until you've voted on every game that fits the session. That's a safety net. Scout normally ends long before that.
- Rule 1 depends on the latest vote, so votes need their times.

### Yes and Nope

- **Yes** moves similar games up, across all their facts.
- **Nope** moves very similar games down a little. It's the weakest signal, because we don't know what the person disliked.
- **Fact answers** say the most, because they name the fact and the direction.

## Hunch

- Score every unseen game by how alike it is to the games you probably want.
- Play three envelopes. The first tests what we learned, and the other two are there to learn more:

| Envelope | Pick                                     | Guess |
| -------- | ---------------------------------------- | ----- |
| 1        | The game we're surest you'd say Yes to   | Yes   |
| 2        | The most informative game that leans Yes | Yes   |
| 3        | The most informative game that leans No  | No    |

- **The sure one comes first.** If it's wrong, that's a big surprise, and there are two envelopes left to recover.
- **Most informative** means the lowest expected games left. For each unseen game, work out the games left after a Yes and after a Nope, then average the two, weighted by the chance of each answer. Being close to 50/50 isn't enough, because such a game might not separate anything useful.
- **Leans Yes** means a chance of 50% or more. If no unseen game leans the way we need, take the most informative one and guess whichever way it leans.
- Envelopes 2 and 3 sometimes swap, so people can't spot where the No is. The votes decide the swap, not chance.
- Games recommended for more players than the session has only come up when nothing else is left.
- Pick them one at a time, so each one learns from the last answer. Nothing is random: the same votes give the same game and guess.
- The answers are ordinary votes and update your fit straight away.
- Save each guess with the chance of a Yes behind it, to compare with the answer. See [Learning from guesses](#learning-from-guesses).
- The sentence about what you want names the value of each fact that your votes raised the most, compared with how common it is on the shelf. Skip values with less than 15% of the total, so a rare one doesn't win on a fluke.

## Champion

Deal three different games, leaving out any you said Nope to:

1. **Your best match:** your highest fit.
2. **Suits everyone:** the highest group fit.
3. **Long shot:** the highest total of your fit and group fit, among games you haven't seen that aren't too close to your best match.

**Deal three more** does the same again without the first three. **I'm easy** sends nothing. If everyone is easy, there's no finale, and the winner is the top of the fit list.

**Sending a champion counts as a yes** on that game, the same as a Yes in Scout or Hunch, so it moves your fit and everyone's group fit. I'm easy records no vote.

## Finale

**Lineup:** everyone's champions, plus two extras that nobody sent:

- **The wildcard** is the highest group fit among games that nobody sent and you haven't seen.
- **The house pick** is the highest group fit among all the games left, seen or not. It's never a champion or the wildcard.

**When people send the same game:**

- It's one entry in the lineup, under all their names, so the finale runs with fewer games.
- If everyone sends the same game, it wins and there's no finale. If anyone said I'm easy, the finale still runs, because they have a save to spend.

### Round one: the trapdoor

Games go on the trapdoor one at a time:

1. The wildcard goes first.
2. After that, the lowest group fit among games that haven't been up yet.
3. A saved game stays up for the rest of the round. A game nobody saves falls.
4. If one game is left, it wins. If every game left has been saved, go to round two.

**The fall order is shown** from the start, so people can see what comes up next before they spend a save.

**Saves:**

- Each person has one save and can't use it on a game that only they sent. If two or more people sent it, any of them can save it, because someone else already wants it.
- **If nobody can save a game, it falls after about 1.5 seconds,** with no countdown. That's just long enough to see what it was. That happens when everyone's save is used, or when the only people with a save left can't use it on that game.

### Round two: the knife

This settles it when more than one game was saved. Fit plays no part.

1. **Deal:** everyone gets a new rope, except one random person who secretly gets a knife. The holder is drawn fresh each deal, so the same person can get it twice.
2. **Pick:** everyone secretly picks one game at the same time. Your own champion is allowed, because someone else already saved it.
3. **Cut:** the knife cuts one rope from its game. If that game has several, it cuts the last one tied on. If it has none, nothing is cut.
4. **Fall:** every game with no rope left falls.
5. If one game is left, it wins. If not, deal again.

**After three deals,** if it's still tied, the group picks from the contenders page.

- **Not picking wastes your rope or knife.**
- **If every game would fall, none do.** The deal still counts. This is mostly for two voters, where one rope faces one knife.
- **With four voters, the first deal usually leaves at most two games.** Three ropes minus one cut can only hold two. If the knife cuts nothing, three can survive.
- **How often it ties:** in 2,000 simulated finales with four voters, about 9% were still tied after three deals. The simulated tastes were made up, so treat that as a rough guess.

**The wildcard can win often, on purpose.** It has the strongest fit of the games people haven't seen, so that's the algorithm doing its job. Simulate how often with these rules and real preferences.

## King of the hill

For one voter, instead of Champion and Finale.

- Take three of their best matches, then their two best among games they haven't seen. Leave out any they said Nope to, and avoid two from the same family.
- Order them weakest match first, so the strongest arrives last.
- The game they tap holds the hill against the next one. Four taps give a winner.
- **Taking the hill counts as a yes** on the challenger, the same as a Yes in Scout or Hunch. Holding the hill records nothing. The page doesn't reload, so the duel carries on where it was.

## Re-rolls and Pick for us

Both are the same roll: a random pick from the top six games on the fit list, each with an equal chance. Surprise is part of the fun, and a bad roll only costs another tap.

- **The top six** leaves out the finale or king of the hill winner, if there is one. Fewer than six is fine.
- **Each phone rolls for itself.** Shuffle the six and go through them. When they run out, shuffle again, but don't show the same game twice in a row.
- **Passing on a roll means nothing.** It's not a Nope, and the game can come up again.
- **Re-rolling a winner does mean something.** The votes led there and it wasn't what they wanted. Save it, but don't change anyone's fit. See [Learning from re-rolls](#learning-from-re-rolls).

## Tuning rounds and fit

- All the numbers above are starting guesses.
- **How many Scout cards and Hunch envelopes?** With random answers in the prototype, about 47 of 122 games were left after Scout and 36 after Hunch. People with real preferences should narrow it faster.
- **Do informative envelopes beat sure ones?** Compare one sure and two informative against two sure Yeses and one sure No. Use the same simulated people, and check games left and how well the winner suits them.
- Test with simulated people who have known tastes. Check how well the winner suits them, and how happy the least happy person is.
- Simulate groups that disagree, such as one person who wants light games and one who wants heavy.
- Check that the order people vote in doesn't change the winner.

## Learning from guesses

Hunch and Scout only involve one person, so a miss points at how we read that person's votes, not at the group. Things to look for:

- **Is the chance honest?** Of the games we gave a 70% chance, about 70% should get a Yes.
- **Which misses were confident?** Those are the most useful. Look at what the games have in common, such as a team mode or a length.
- **Is a fact missing?** If misses share something we don't score yet, like meanness or theme, that's the next fact to add.
- **Do later guesses beat earlier ones?** If not, more Scout cards aren't helping.

Two cautions:

- **Three guesses a session is very little,** and two of them are close calls on purpose, so expect plenty of misses. Judge them against their saved chance, not by how many were right. Scout helps: replay its Yes and Nope votes in order and work out the chance before each one. That needs nothing extra stored.
- **To test a change,** replay old votes through the new version and compare. The saved chance shows what the old version believed.

## Learning from re-rolls

Compare each re-rolled winner with the game the group played instead. Things to look for:

- **They went back to the winner.** They were curious, or wanted to see the dice. Not a miss.
- **They played something with a much lower fit.** We misread what they wanted.
- **They played something with a similar fit.** The winner was close, and something we don't track decided it, such as a missing box.
- **The same game keeps getting re-rolled.** Its data may be wrong.

## Open questions

- **What counts as a family?** The prototype uses the first word of the name. Real data would be better.
- **"You haven't seen" for the wildcard:** the prototype checks one person. In a real group, should it be a game nobody has seen, or one most people haven't?
- **When do we decide there's only one voter?** See [DESIGN.md](DESIGN.md#open-questions).
