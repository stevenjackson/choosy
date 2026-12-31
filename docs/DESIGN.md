# Choosy design

Choosy helps a group pick a board game. Each person reacts to real games on their own phone, and the app works out what the group would enjoy.

Prototype: [canvas](https://claude.ai/artifact/GbbF18gUF53iceaXuJzDGp), artboard **A2. Tap the facts**

Phases prototype: [Choosy: road to the finale](https://claude.ai/artifact/5cYTAouFLgtVLcnXp7mvux)

## Principles

- **A game is an example, not just a candidate.** With about 120 games, most votes teach the app about traits (length, meanness), not about that one game.
- **React to something real.** Always show an actual game, never an abstract preference form.
- **Work for people who haven't played it.** A box cover alone isn't enough.
- **Voting is optional.** Nobody has to play Choosy to play the board game.
- **Ask a little at a time.** Three facts per card, never the full list.
- **No real-time pressure before the finale.** People join, vote and leave whenever they like. The finale is the one timed part, and it only starts when someone starts it.
- **Build to something.** Each round asks a different question, looks different and asks for fewer decisions than the last.
- **Good enough wins.** We're finding a game that suits tonight, not the best game ever. Anyone can say "Pick for us" at any point.

## Flow

1. **Setup:** the first person sets player count and time available.
2. **Scout:** react to games, so the app learns what you like.
3. **Hunch:** the app guesses your answers, to test what it learned.
4. **Champion:** send one game to the finale. With one voter, king of the hill replaces this and the finale.
5. **Finale:** games drop through a trapdoor and each person can save one. If several are saved, a secret knife settles it.
6. **Winner:** play it, or re-roll. If there's time left, it comes with next courses.

**Pick for us** skips from any round straight to a winner.

## Phases

Each round has its own background, layout and main action, so it's obvious you've moved on. Between Scout, Hunch and Champion, a full screen shows how many games are left and introduces the next round.

| Round            | Background           | Layout                          | Main action                 |
| ---------------- | -------------------- | ------------------------------- | --------------------------- |
| Scout            | Marigold             | One card under a shelf of games | Nope and Yes                |
| Hunch            | Purple               | A sealed envelope               | Not for me and I'd play it  |
| Champion         | Brick red            | Three stacked posters           | Send in the game you picked |
| Finale           | Ink                  | A trapdoor and a countdown      | Save it, then pick a game   |
| King of the hill | Sky blue             | Two games on a green hill       | Tap the game to keep        |
| Winner           | The game's own cover | Full screen                     | We're playing this          |

### Scout

- The card from [Cards](#cards), with the shelf above it. Spines fall as games stop fitting.
- Ends when the app is confident enough, with a limit on cards. The prototype stops after 3 to 5 cards. Just right doesn't count as a card.

### Hunch

- The app says what it thinks you want: "I think you want a free-for-all, with some rules to chew on, for 30 to 45 minutes."
- It shows a game with its guess sealed in an envelope. You answer, then the envelope opens.
- Your answers count as normal votes, so a wrong guess improves the match.
- The prototype plays three envelopes. At least one is a game it expects you to turn down.

### Champion

- You're dealt three games: your best match, one that suits everyone, and a long shot you haven't seen.
- The one you pick goes to the finale under your name.
- **Deal three more** is for "not these". It works once, so nobody ends up browsing the whole list.
- **I'm easy** is for "I don't mind". You send no champion but keep your save, so you help decide whose game survives. The finale runs with one fewer game.
- If everyone is easy, skip the finale and go straight to **Pick for us**.

### Finale

- The lineup is everyone's champions plus a wildcard: a strong group match that you haven't seen. It can win often, and that's fine: nobody has seen every game, so finding one the group likes better is the point.
- **The house pick joins them:** the best group match that isn't already in the lineup. Nobody sent it, so anyone can save it.
- **If everyone sends the same game, it wins** and there's no finale. If anyone said I'm easy, the finale still runs.
- The last game standing wins.
- **There's no veto.** Champions are picked at different times, so a veto would mean throwing out a game someone already sent. A Nope lowers a game's group fit, which puts it on the trapdoor sooner. The knife only cuts one rope, so a game with more support can survive it. The group can also re-roll any winner.

#### Round one: the trapdoor

- **The wildcard goes on the trapdoor first.** Nobody chose it, so someone has to spend a save to keep it.
- After that, the game with the lowest group fit goes on the trapdoor. The fall order is on screen from the start.
- **Each game gets a 7 second countdown.**
- **A save ends the countdown right away.** Show the safe animation, then move on to the next game. If nobody saves it, the countdown runs out and the game falls.
- **If nobody can save a game,** say **Nobody can save it** for about 1.5 seconds, then drop it with no countdown. People can see what it was, but nobody waits on something they can't change.
- The trapdoor says what the game does to the evening: **Takes the whole evening** or **Leaves room for more**. People should know that before they spend a save.
- **Each person has one save.** A saved game is safe for the rest of the round.
- **You can't save a game only you sent.** Someone else has to want it too, so talk them into it. If two or more people sent the same game, any of them can save it.
- **Your save is a rope,** so you can see where it went:
  - It sits at the bottom of your screen: bright when you have it, an empty outline when it's used.
  - When you save a game, the rope flies up and ties onto it. It stays there with your name on it, so everyone can see who saved what.
  - With reduced motion on, nothing flies. The rope just appears on the game.

#### Round two: the knife

If more than one game was saved, all of them hang over the trapdoor at once.

- **Someone taps Deal.** Everyone gets a new rope, but one person secretly gets a knife instead.
- **Everyone picks a game in secret, at the same time.** There are 10 seconds, and you can switch until time runs out. Once everyone has picked, the reveal comes about a second and a half later.
- **The rope and knife screens look alike,** and both are one tap on a game, so nobody can spot the knife by watching. Others only see **Choosing** or **Picked** next to your name.
- **The reveal:** all the ropes show at once, the knife cuts one, then every game with no rope left falls.
- **Ropes have no names here,** except your own on your own phone. Otherwise the person without one is obviously the knife. The app never says who had it.
- **If it's still tied, deal again,** up to three deals. The headline says when it's the last one. After that, go to **Contenders**.

### King of the hill (one voter)

Saves need other people. With one voter, this replaces Champion and Finale. A table sharing one tablet counts as one voter.

- Scout and Hunch work the same as with a group.
- The app picks five good matches, at least two of them games the voter hasn't seen.
- Two games face off. Tap the one you'd rather play. It holds the hill, and the next challenger arrives.
- The strongest match comes last, so it builds up. Four taps give a winner.
- There's no countdown, so a table can argue first.
- Each game says how much of the evening it leaves.
- Next courses and re-rolls work the same. The fit list is the one voter's own.

### Winner

- **We're playing this** saves the game as the group's choice. Anyone can tap it, and it decides for everyone.
- **You stay on the winner screen,** now showing the chosen game. Re-roll goes away, next courses stay, and a link to **Leaders** lets you change the choice.
- **Everyone else gets there too.** Once a game is chosen, opening the app goes straight to it.
- **Choosing doesn't end the session,** because the group may come back for the next course. **New session** ends it.
- **Re-roll** flicks through the top six games on the group's fit list and lands on one at random. Roll as often as you like. Games can come up again.
- **Rolling is just seeing what comes up.** Each phone rolls for itself, and nothing is decided until someone taps **We're playing this**.
- **Back to the winner:** after re-rolling a finale or king of the hill winner, one tap brings it back.
- **Pick for us** is the same roll, so it can surprise you. If you don't like it, re-roll.
- Once you've chosen, it suggests two similar games in case the box is missing.

### Next courses

The winner is the main course. If it leaves time over, the app fills the rest of the evening, so a 15 minute winner doesn't end a 2 hour night.

- The winner takes its time first. Only games that fit the time left are offered.
- Fill from the finale's dropped games, last to fall first, then from the group's fit list. Losing the finale can still mean getting played.
- Count setup time between games, or the evening won't really fit.
- If nothing else fits, the winner stands alone. That's also when the trapdoor says **Takes the whole evening**.
- Each roll shows its own courses. A re-rolled finale or king of the hill winner isn't offered as a course.

## Screens

### Setup

- Player stepper (2 to 8) and time slider (15 min to 4 hours).
- A shelf of game spines. Games that don't fit fade and drop as you adjust.
- The start button shows how many games fit.
- Below it, a link joins the session already running. It says **Rejoin session** when there is one.
- **The setup badge** ("4 players, 1 hour") sits top left on Scout, Hunch, Champion, king of the hill, the finale lineup and Leaders. Tapping it opens Setup on the same numbers. Starting from there makes a new session for everyone.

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

### Contenders

Where a finale goes if it's still tied after three deals.

- The tied games come first and largest, each with **Play this**.
- The games that fell are listed below, last to fall first, and can be played too.
- The first **Play this** decides it for everyone and opens the winner screen.

### Leaders

- Top five games. The first is large, with **We're playing this**.
- Every game has **Yes**. Tap a game for its sheet, which can also pick it.
- Can include games nobody has seen yet, if they fit what people said.
- Shows who said Yes.
- **Back to cards** and **Undo**.

### Winner screen

- Large cover, pitch, who can teach it.
- **Re-roll** rolls another of the top six. **Back to the winner** undoes it. **New session** starts again.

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
| No votes              | Fine with anything.                             |

## Choosing the next card

- **Rounds, not card counts,** decide what a card is for. Scout learns what you like, Hunch tests it, and other people's tastes come in at Champion.
- **Your own answer always wins.** Tap Deeper and you get a deeper game.
- **Cards never say who influenced them.**
- **Other people never affect your Scout or Hunch.** Details are in [ALGORITHM.md](ALGORITHM.md#rounds).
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
| Brick red     | `#A93324` | Champion background                           |
| Purple        | `#664F99` | Hunch background                              |
| Sky blue      | `#C5DFE8` | King of the hill background                   |

- **Type:** Rubik. 900 for titles and game names, 700 for buttons, 400 to 500 for body. Nothing below 13px, except short labels and shelf names at 12px.
- **Shape:** 24px corners on cards, 18px on fact buttons, full pills for actions.
- **Layout:** designed at 390 × 844, one-handed, with main actions near the bottom.
- **Page color:** set with `data-page` on `<main>`. The colors live in `layout.css`. On a phone the color fills the screen. From 480px wide, the page is a box on a darker shade of its own color.
- **Covers:** prototype art is a stand-in. Real box covers will need a layout that doesn't print the name over them.
- **Motion:** short (250ms), and off when the phone asks for reduced motion.

## Accessibility

- Touch targets at least 44px, except the "×" remove icon, which sits inside a 44px button.
- Real buttons and labeled controls throughout.
- Selected states change the fill strongly (light to dark), not just the hue.

## Open questions

- **How many Scout cards and Hunch envelopes?** 3 to 5 and 3 are guesses. With random answers in the prototype, about 47 of 122 games were left after Scout and 36 after Hunch. Tune with real votes.
- **When do we decide there's only one voter?** The obvious moment is the end of Hunch. What if a second person joins after that?
- **Does anyone ever pick the long shot?** If not, deal a second game they'll probably like instead. Compare how often people send each of the three cards, and how often they tap Deal three more.
- **Does the finale need everyone together?** The prototype assumes so. If someone has left, does their champion still compete?
- **Is leaving out "Please no" OK?** If groups keep re-rolling because one person can't stand the winner, we need something stronger.
- **Does Leaders still have a place?** The phases prototype doesn't have it.
- **Do people try to beat the Hunch?** If they answer to fool the app, the votes stop being useful.
- **Two taps for a direction:** does it feel slow compared with one?
- **Leaders reorder as you vote:** should rows hold still until you leave the screen?
- **Who knows which games:** the prototype assumes you know a game unless you say otherwise. Better to record it once per person, outside a session?
- **Running out of cards:** repeat games, or send people to Leaders as the prototype does?

## Not in the prototype yet

- Real multi-user sessions. Mo, Priya and Jun are simulated.
- An invite link or join screen.
- The real collection. The 18 sample games use estimated ratings and teaching times.

## Later ideas

- **Your picks:** a private list of your own fact answers, each with Remove. Add it if people ask why they're seeing a game.
- **This or that:** a single head-to-head round to settle a close finish.
