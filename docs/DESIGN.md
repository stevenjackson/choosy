# Choosy design

Choosy helps a group pick a board game. Each person reacts to real games on their own phone, and the app works out what the group would enjoy.

Prototype: [canvas](https://claude.ai/artifact/GbbF18gUF53iceaXuJzDGp), artboard **A2. Tap the facts**

## Principles

- **A game is an example, not just a candidate.** With about 120 games, most votes teach the app about traits (length, meanness), not about that one game.
- **React to something real.** Always show an actual game, never an abstract preference form.
- **Work for people who haven't played it.** A box cover alone isn't enough.
- **Voting is optional.** Nobody has to play Choosy to play the board game.
- **Ask a little at a time.** Three facts per card, never the full list.
- **No real-time pressure.** People join, vote and leave whenever they like.

## Flow

1. **Setup:** the first person sets player count and time available.
2. **Cards:** each person reacts to games, for as long as they like.
3. **Leaders:** anyone can check the ranking and vote directly, at any point.
4. **Final:** someone taps "We're playing this".

## Screens

### Setup

- Player stepper (2 to 8) and time slider (15 min to 4 hours).
- A shelf of game spines. Games that don't fit fade and drop as you adjust.
- The start button shows how many games fit.

### Cards

Top to bottom:

- **Session summary** (tap to start over) and **Undo**.
- **Why this game:** "Shorter than Ticket to Ride", "Something close to Azul".
- **Cover:** tap for "How it plays".
- **One-line pitch**, such as "Trade, build, and argue about sheep."
- **Comparison** to a game you said Yes to: "Like The Crew, but meaner".
- **Haven't played it** toggle.
- **Three fact buttons** (see below).
- **Nope** and **Yes**.
- **Who's here**, and **See leaders**. The leading game isn't named here, so it can't sway votes.

### How it plays (sheet)

- Pitch, short rules summary, all facts, player range.
- Who here knows it, and how long it takes to teach.
- Opening it never counts as a vote.

### Leaders

- Top five games. The first is large, with **We're playing this**.
- Every game has **Yes** and **Please no**. Tap a game for its sheet, which can also pick it.
- Can include games nobody has seen yet, if they fit what people said.
- Shows who said Yes. A "Please no" shows only as "Someone said please no".
- **Back to cards** and **Undo**.

### Final

- Large cover, pitch, who can teach it.
- **Change our minds** returns to Leaders. **New session** starts again.

## Fact buttons

Tapping a fact swaps the row for its answers.

| Fact          | Example          | Answers                                                               |
| ------------- | ---------------- | --------------------------------------------------------------------- |
| Length        | 45 min           | Shorter, Longer, Just right                                           |
| Complexity    | Some rules       | Simpler, Deeper, Just right                                           |
| Meanness      | Cutthroat        | Nicer, Meaner, Just right                                             |
| Format        | Free-for-all     | The other formats (Work together, In teams, Free-for-all), Just right |
| Deck building | No deck building | The opposite, Just right                                              |

- **A direction** moves to a game that really is shorter, nicer and so on. Answers that lead nowhere are hidden.
- **Just right** stays on the card, so you can react to several facts.
- The app picks the three facts that best split the remaining games and that you've been asked about least.

## What each action means

| Action                | Meaning                                         |
| --------------------- | ----------------------------------------------- |
| Yes                   | I'd play this. Show me something close.         |
| Nope                  | Not this. Counts half if you haven't played it. |
| Shorter, Meaner, etc. | Next card goes that way. After that, a lean.    |
| Just right            | Lean toward this value.                         |
| Please no             | Strong objection. Sinks the game for the group. |
| No votes              | Fine with anything.                             |

## Choosing the next card

- **Cards 1 to 3:** varied games, based only on you, to learn quickly.
- **Cards 4 to 7:** your best fits, steering away from games someone else would probably dislike.
- **Card 8 onward:** mostly the group's top games that you haven't reacted to.
- **After card 10:** suggest stopping, with "That's enough to go on", **See leaders** and **Keep going**. Just right doesn't count as a card.
- **Your own answer always wins.** Tap Deeper and you get a deeper game. The group only affects how big the step is.
- **"Please no" removes a game** from everyone's cards.
- **Cards never say who influenced them.**
- The prototype doesn't do group steering yet. It uses only your own votes. Details are in [ALGORITHM.md](ALGORITHM.md#cards-and-ranking).
- **The next card obeys your tap.** Tap Longer and the next game is longer, whatever you said before.
- **After that, answers are leans, not limits.** Games that miss your answers by a little come up later, and games that miss by a lot come up last. None are removed. Details are in [ALGORITHM.md](ALGORITHM.md#fact-answers).
- **Ranges are inferred, not shown.** "Nicer than Root" and "Meaner than Wingspan" together make a range.

## Ranking for the group

- Player count and time are hard limits.
- Everyone counts equally. Forty votes don't outweigh two.
- The score blends average fit with the least happy person's fit (70/30 in the prototype).
- If nobody knows a game, its teaching time must also fit, and it ranks slightly lower.

## Visual design

**Feel:** a bright game shelf. Flat color, bold type, big rounded shapes, and the covers do the decorating.

| Color         | Hex       | Use                                           |
| ------------- | --------- | --------------------------------------------- |
| Marigold      | `#FFC531` | Background, and "We're playing this" on white |
| Ink           | `#1D1A2B` | Text, primary buttons, selected state         |
| White         | `#FFFFFF` | Cards, secondary buttons                      |
| Lilac grey    | `#ECEAF2` | Quiet buttons and tags on white               |
| Pale marigold | `#FFE9A8` | "Just right"                                  |
| Brick red     | `#C8402F` | Active "Please no"                            |

- **Type:** Rubik. 900 for titles and game names, 700 for buttons, 400 to 500 for body. Nothing below 13px.
- **Shape:** 24px corners on cards, 18px on fact buttons, full pills for actions.
- **Layout:** designed at 390 × 844, one-handed, with main actions near the bottom.
- **Covers:** prototype art is a stand-in. Real box covers will need a layout that doesn't print the name over them.
- **Motion:** short (250ms), and off when the phone asks for reduced motion.

## Accessibility

- Touch targets at least 44px, except the "×" remove icon, which sits inside a 44px button.
- Real buttons and labeled controls throughout.
- Selected states change the fill strongly (light to dark), not just the hue.

## Open questions

- **Two taps for a direction:** does it feel slow compared with one?
- **Leaders reorder as you vote:** should rows hold still until you leave the screen?
- **Who knows which games:** the prototype assumes you know a game unless you say otherwise. Better to record it once per person, outside a session?
- **Ending a session:** can anyone tap "We're playing this", or only the person who started it?
- **Running out of cards:** repeat games, or send people to Leaders as the prototype does?

## Not in the prototype yet

- Real multi-user sessions. Mo, Priya and Jun are simulated.
- An invite link or join screen.
- The real collection. The 18 sample games use estimated ratings and teaching times.

## Later ideas

- **Your picks:** a private list of your own fact answers, each with Remove. Add it if people ask why they're seeing a game.
- **This or that:** a single head-to-head round to settle a close finish.
- **Several short games** to fill a longer evening.
